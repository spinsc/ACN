-- Teste de cartoes_estorno_assinatura.sql (23/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE ESTORNO E ASSINATURA"; o total e as falhas vêm na frente).
-- Roda como a conta de teste ZZTESTE, com cartões, gastos e contas fixas INVENTADOS. Só vale DEPOIS de a migração estar aplicada.
do $teste$
declare
  r text := ''; j jsonb; total int; falhas int; abas_antes jsonb; ver_antes boolean; perfil_antes text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes date := date_trunc('month', (now() at time zone 'America/Sao_Paulo')::date)::date;
  v_cart uuid; v_cart2 uuid; v_c1 uuid; v_compra uuid; v_cr uuid; v_cr2 uuid; v_cr3 uuid; v_e uuid; v_e2 uuid; v_e3 uuid; v_car timestamptz;
  v_cf uuid; v_cf2 uuid; v_cf3 uuid; v_linha uuid; v_linha2 uuid; v_n int; v_val numeric; v_fecha date; v_ult int;
  v_rateio jsonb; v_fechado boolean; v_cf4 uuid;
begin
  select abas_permitidas, ver_valores, perfil into abas_antes, ver_antes, perfil_antes from public.auth_usuarios where id = zz;
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, ver_valores = true, perfil = 'Almoxarifado' where id = zz;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  select id into v_c1 from public.centros_custo order by id limit 1;
  v_rateio := jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100));

  execute 'set local role authenticated';
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ E1', '9991', 10, 17) returning id into v_cart;
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ E2', '9992', 10, 17) returning id into v_cart2;

  -- a compra e as linhas de estorno da fatura de dezembro
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ compra Mercado Livre', 'cartao_id', v_cart, 'dia_compra', '2026-12-05', 'valor', '100', 'rateio', v_rateio));
  v_compra := (j->>'id')::uuid;
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ estorno A', 'cartao_id', v_cart, 'dia_compra', '2026-12-15', 'valor', '100', 'estorno', true, 'fatura_mes', '2026-12-01', 'rateio', v_rateio));
  v_cr := (j->>'id')::uuid;
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ estorno B', 'cartao_id', v_cart, 'dia_compra', '2026-12-15', 'valor', '30', 'estorno', true, 'fatura_mes', '2026-12-01', 'rateio', v_rateio));
  v_cr2 := (j->>'id')::uuid;
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ estorno outro cartão', 'cartao_id', v_cart2, 'dia_compra', '2026-12-15', 'valor', '100', 'estorno', true, 'fatura_mes', '2026-12-01', 'rateio', v_rateio));
  v_cr3 := (j->>'id')::uuid;

  -- ══ Estorno esperado ══
  j := public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ devolução do pedido', 'fornecedor', 'Mercado Livre', 'dia_compra', '2026-12-05', 'valor', '100', 'data_esperada', '2026-12-20'));
  v_e := (j->>'id')::uuid;
  r := r || case when (j->>'ok')::boolean and (j->>'numero') like 'ES-%' and exists (select 1 from public.cartao_estornos x where x.id = v_e and x.empresa = 'ACN' and x.fatura_ref = date '2026-12-01'
      and x.situacao = 'esperado' and x.valor = 100 and x.cartao_id = v_cart and x.credito_id is null and jsonb_array_length(x.historico) = 1)
    then 'OK    anotar o estorno esperado: empresa do cartão, fatura da compra, situação "esperado" e uma linha de histórico' else '<< FALHA esperar ' || j::text end || E'\n';
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'descricao', 'ZZ sem cartão', 'dia_compra', '2026-12-05', 'valor', '10'));
    r := r || '<< FALHA aceitou sem cartão' || E'\n'; exception when sqlstate 'CE004' then r := r || 'OK    pede o cartão' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ab', 'dia_compra', '2026-12-05', 'valor', '10'));
    r := r || '<< FALHA aceitou descrição curta' || E'\n'; exception when sqlstate 'CE005' then r := r || 'OK    pede a descrição (3 letras)' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ futuro', 'dia_compra', (v_hoje + 1)::text, 'valor', '10'));
    r := r || '<< FALHA aceitou compra no futuro' || E'\n'; exception when sqlstate 'CE006' then r := r || 'OK    a compra não pode ser no futuro' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ zero', 'dia_compra', '2026-12-05', 'valor', '0'));
    r := r || '<< FALHA aceitou valor zero' || E'\n'; exception when sqlstate 'CE007' then r := r || 'OK    o valor tem de ser maior que zero' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ milésimo', 'dia_compra', '2026-12-05', 'valor', '10.005'));
    r := r || '<< FALHA aceitou meio centavo' || E'\n'; exception when sqlstate 'CE007' then r := r || 'OK    só dois centavos' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ data', 'dia_compra', '2026-12-05', 'valor', '10', 'data_esperada', '2026-12-01'));
    r := r || '<< FALHA aceitou data antes da compra' || E'\n'; exception when sqlstate 'CE008' then r := r || 'OK    a data esperada não vem antes da compra' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'pagamento_id', v_cr, 'descricao', 'ZZ de estorno', 'valor', '10'));
    r := r || '<< FALHA aceitou estorno como compra de origem' || E'\n'; exception when sqlstate 'CE009' then r := r || 'OK    a compra de origem não pode ser uma linha de estorno' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ formato', 'dia_compra', 'ontem', 'valor', '10'));
    r := r || '<< FALHA aceitou data ilegível' || E'\n'; exception when sqlstate 'CE010' then r := r || 'OK    campo ilegível é recusado em português' || E'\n'; end;
  -- a partir da compra: o cartão, o dia e a descrição vêm dela
  j := public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'pagamento_id', v_compra, 'valor', '40'));
  v_e2 := (j->>'id')::uuid;
  r := r || case when exists (select 1 from public.cartao_estornos x where x.id = v_e2 and x.cartao_id = v_cart and x.dia_compra = date '2026-12-05' and x.pagamento_id = v_compra and x.descricao = 'ZZ compra Mercado Livre')
    then 'OK    a partir da compra: cartão, dia e descrição vêm dela' else '<< FALHA esperar pela compra' end || E'\n';

  -- editar
  select atualizado_em into v_car from public.cartao_estornos where id = v_e;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'editar', 'id', v_e, 'atualizado_em', (v_car - interval '1 minute')::text, 'descricao', 'ZZ devolução do pedido', 'valor', '90'));
    r := r || '<< FALHA editou com carimbo velho' || E'\n'; exception when sqlstate 'CE003' then r := r || 'OK    estorno que mudou depois de aberto: manda ler de novo' || E'\n'; end;
  perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'editar', 'id', v_e, 'atualizado_em', v_car::text, 'descricao', 'ZZ devolução do pedido', 'fornecedor', 'Mercado Livre', 'valor', '90', 'data_esperada', '2026-12-22'));
  r := r || case when exists (select 1 from public.cartao_estornos x where x.id = v_e and x.valor = 90 and x.data_esperada = date '2026-12-22' and jsonb_array_length(x.historico) = 2 and (x.historico -> 1) ->> 'texto' like '%passou de%para%')
    then 'OK    editar o valor e a data, e o histórico diz de quanto para quanto' else '<< FALHA editar' end || E'\n';

  -- ligar
  select atualizado_em into v_car from public.cartao_estornos where id = v_e;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'ligar', 'id', v_e, 'atualizado_em', v_car::text, 'credito_id', v_cr3));
    r := r || '<< FALHA ligou linha de outro cartão' || E'\n'; exception when sqlstate 'CE012' then r := r || 'OK    só liga linha de estorno do MESMO cartão' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'ligar', 'id', v_e, 'atualizado_em', v_car::text, 'credito_id', v_compra));
    r := r || '<< FALHA ligou uma cobrança' || E'\n'; exception when sqlstate 'CE012' then r := r || 'OK    cobrança não vale como crédito' || E'\n'; end;
  j := public.cartao_estorno_gravar(jsonb_build_object('acao', 'ligar', 'id', v_e, 'atualizado_em', v_car::text, 'credito_id', v_cr));
  r := r || case when exists (select 1 from public.cartao_estornos x where x.id = v_e and x.situacao = 'recebido' and x.credito_id = v_cr and x.valor_recebido = 100 and x.recebido_em is not null)
      and j->'avisos' = '["valor_diferente"]'::jsonb and (j->>'valor_recebido')::numeric = 100
    then 'OK    ligar a linha de crédito: "recebido", valor da linha (100) e o aviso de que difere do esperado (90)' else '<< FALHA ligar ' || j::text end || E'\n';
  select atualizado_em into v_car from public.cartao_estornos where id = v_e2;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'ligar', 'id', v_e2, 'atualizado_em', v_car::text, 'credito_id', v_cr));
    r := r || '<< FALHA a mesma linha ligou a dois estornos' || E'\n'; exception when sqlstate 'CE013' then r := r || 'OK    uma linha de crédito não vale para dois estornos' || E'\n'; end;
  select atualizado_em into v_car from public.cartao_estornos where id = v_e;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'editar', 'id', v_e, 'atualizado_em', v_car::text, 'descricao', 'ZZ devolução do pedido', 'valor', '50'));
    r := r || '<< FALHA editou estorno recebido' || E'\n'; exception when sqlstate 'CE011' then r := r || 'OK    estorno recebido não se edita (desliga-se antes)' || E'\n'; end;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'cancelar', 'id', v_e, 'atualizado_em', v_car::text, 'motivo', 'nao vem'));
    r := r || '<< FALHA cancelou estorno recebido' || E'\n'; exception when sqlstate 'CE011' then r := r || 'OK    estorno recebido não se cancela' || E'\n'; end;

  -- desligar
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'desligar', 'id', v_e, 'atualizado_em', v_car::text, 'motivo', 'erro'));
    r := r || '<< FALHA desligou sem motivo' || E'\n'; exception when sqlstate 'CE015' then r := r || 'OK    desligar pede motivo (5 letras)' || E'\n'; end;
  perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'desligar', 'id', v_e, 'atualizado_em', v_car::text, 'motivo', 'liguei a linha errada'));
  r := r || case when exists (select 1 from public.cartao_estornos x where x.id = v_e and x.situacao = 'esperado' and x.credito_id is null and x.valor_recebido is null and x.recebido_em is null)
    then 'OK    desligado: volta a ser esperado e a linha fica livre' else '<< FALHA desligar' end || E'\n';
  select atualizado_em into v_car from public.cartao_estornos where id = v_e;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'desligar', 'id', v_e, 'atualizado_em', v_car::text, 'motivo', 'de novo sem ligar'));
    r := r || '<< FALHA desligou o que não estava ligado' || E'\n'; exception when sqlstate 'CE016' then r := r || 'OK    não desliga o que não está ligado' || E'\n'; end;

  -- a linha de crédito tirada da fatura devolve o estorno ao "esperado"
  perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'ligar', 'id', v_e, 'atualizado_em', v_car::text, 'credito_id', v_cr));
  perform public.compra_pagamento_cancelar(v_cr, 'teste de tirar a linha');
  r := r || case when exists (select 1 from public.cartao_estornos x where x.id = v_e and x.situacao = 'esperado' and x.credito_id is null and (x.historico -> -1) ->> 'texto' like '%tirada da fatura%')
    then 'OK    a linha de crédito tirada da fatura devolve o estorno a "esperado"' else '<< FALHA linha tirada' end || E'\n';

  -- cancelar
  select atualizado_em into v_car from public.cartao_estornos where id = v_e2;
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'cancelar', 'id', v_e2, 'atualizado_em', v_car::text, 'motivo', 'ab'));
    r := r || '<< FALHA cancelou sem motivo' || E'\n'; exception when sqlstate 'CE015' then r := r || 'OK    cancelar pede motivo' || E'\n'; end;
  perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'cancelar', 'id', v_e2, 'atualizado_em', v_car::text, 'motivo', 'o fornecedor não vai devolver'));
  select atualizado_em into v_car from public.cartao_estornos where id = v_e2;
  r := r || case when exists (select 1 from public.cartao_estornos x where x.id = v_e2 and x.situacao = 'cancelado' and x.cancelado_motivo = 'o fornecedor não vai devolver' and x.cancelado_em is not null)
    then 'OK    estorno cancelado com o motivo' else '<< FALHA cancelar' end || E'\n';
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'ligar', 'id', v_e2, 'atualizado_em', v_car::text, 'credito_id', v_cr2));
    r := r || '<< FALHA ligou estorno cancelado' || E'\n'; exception when sqlstate 'CE011' then r := r || 'OK    estorno cancelado não recebe linha' || E'\n'; end;

  -- permissão: sem "Ver valores" nem lê nem grava
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  begin perform public.cartao_estorno_gravar(jsonb_build_object('acao', 'esperar', 'cartao_id', v_cart, 'descricao', 'ZZ sem permissão', 'dia_compra', '2026-12-05', 'valor', '10'));
    r := r || '<< FALHA gravou sem Ver valores' || E'\n'; exception when sqlstate '42501' then r := r || 'OK    sem "Ver valores" não grava estorno' || E'\n'; end;
  select count(*) into v_n from public.cartao_estornos;
  r := r || case when v_n = 0 then 'OK    sem "Ver valores" a tabela de estornos vem vazia' else '<< FALHA leu ' || v_n || ' estorno(s) sem Ver valores' end || E'\n';
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';
  r := r || case when not has_function_privilege('anon', 'public.cartao_estorno_gravar(jsonb)', 'execute') and has_function_privilege('authenticated', 'public.cartao_estorno_gravar(jsonb)', 'execute')
      and not has_function_privilege('anon', 'public.cartao_linha_valor(uuid,numeric,numeric)', 'execute')
      and not has_table_privilege('authenticated', 'public.cartao_estornos', 'insert') and not has_table_privilege('authenticated', 'public.cartao_estornos', 'update') and not has_table_privilege('anon', 'public.cartao_estornos', 'select')
    then 'OK    a chave pública não executa nada e ninguém grava direto na tabela' else '<< FALHA direitos' end || E'\n';

  -- ══ Assinatura no cartão ══
  begin perform public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ sem marca', 'empresa', 'ACN', 'credor_nome', 'ZZ Software', 'valor', '10', 'dia_vencimento', 1, 'inicio', '2026-12-01', 'rateio', v_rateio, 'cartao_id', v_cart));
    r := r || '<< FALHA cartão sem marcar assinatura' || E'\n'; exception when sqlstate 'CP180' then r := r || 'OK    só a assinatura se paga no cartão' || E'\n'; end;
  begin perform public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ outra empresa', 'empresa', 'DETECH', 'credor_nome', 'ZZ Software', 'valor', '10', 'dia_vencimento', 1, 'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true, 'cartao_id', v_cart));
    r := r || '<< FALHA empresa diferente da do cartão' || E'\n'; exception when sqlstate 'CP182' then r := r || 'OK    a empresa que paga é a do cartão' || E'\n'; end;
  begin perform public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ cartão fantasma', 'empresa', 'ACN', 'credor_nome', 'ZZ Software', 'valor', '10', 'dia_vencimento', 1, 'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true, 'cartao_id', gen_random_uuid()));
    r := r || '<< FALHA cartão que não existe' || E'\n'; exception when sqlstate 'CP181' then r := r || 'OK    cartão que não existe é recusado' || E'\n'; end;
  execute 'reset role';
  update public.cartoes set ativo = false where id = v_cart2;
  execute 'set local role authenticated';
  begin perform public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ cartão inativo', 'empresa', 'ACN', 'credor_nome', 'ZZ Software', 'valor', '10', 'dia_vencimento', 1, 'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true, 'cartao_id', v_cart2));
    r := r || '<< FALHA cartão desativado' || E'\n'; exception when sqlstate 'CP181' then r := r || 'OK    cartão desativado não recebe assinatura nova' || E'\n'; end;
  execute 'reset role';
  update public.cartoes set ativo = true where id = v_cart2;
  execute 'set local role authenticated';

  execute 'reset role';
  v_fechado := public.centro_custo_mes_fechado(v_mes);
  execute 'set local role authenticated';
  if v_fechado then
    r := r || 'OK    (sem teste da geração: o mês dos centros de custo está fechado, nada nasce nele)' || E'\n';
  else
    j := public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ Assinatura', 'empresa', 'ACN', 'credor_nome', 'ZZ Software', 'valor', '49.90', 'dia_vencimento', 1,
      'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true, 'cartao_id', v_cart));
    v_cf := (j->>'id')::uuid;
    r := r || case when (j->>'gerados')::int = 1 then 'OK    criar a assinatura no cartão já gera a linha do mês' else '<< FALHA gerados ' || coalesce(j->>'gerados', '?') end || E'\n';
    select g.id into v_linha from public.compras_pagamentos g where g.conta_fixa_id = v_cf and g.conta_fixa_mes = v_mes;
    r := r || case when v_linha is not null and exists (select 1 from public.compras_pagamentos g where g.id = v_linha and g.forma = 'credito' and g.cartao_id = v_cart and g.empresa = 'ACN' and g.parcelas = 1
        and g.dia_compra = v_mes and g.fornecedor = 'ZZ Software' and g.rateio = v_rateio and not g.estorno and g.pedido_id is null and g.cancelado_em is null and g.descricao like 'ZZ Assinatura — %')
      and exists (select 1 from public.compras_pagamentos_valores v where v.pagamento_id = v_linha and v.valor = 49.90 and v.parcelas_valores = array[49.90])
      and exists (select 1 from public.compras_pagamentos_parcelas pc where pc.pagamento_id = v_linha and pc.n = 1 and pc.fatura_mes = v_mes)
      then 'OK    a linha da fatura: crédito, cartão, empresa do cartão, dia da cobrança, valor combinado, rateio e a fatura certa' else '<< FALHA linha gerada' end || E'\n';
    r := r || case when not exists (select 1 from public.financeiro_titulos t where t.conta_fixa_id = v_cf) then 'OK    a assinatura no cartão não gera título' else '<< FALHA gerou título' end || E'\n';
    execute 'reset role';
    v_n := public.financeiro_contas_fixas_gerar(null, v_cf);
    execute 'set local role authenticated';
    r := r || case when v_n = 0 and (select count(*) from public.compras_pagamentos where conta_fixa_id = v_cf) = 1 then 'OK    rodar a rotina de novo não repete a linha' else '<< FALHA repetiu ' || v_n end || E'\n';
    -- a linha que uma pessoa tirou não nasce de novo
    perform public.compra_pagamento_cancelar(v_linha, 'teste de tirar a linha');
    execute 'reset role';
    v_n := public.financeiro_contas_fixas_gerar(null, v_cf);
    execute 'set local role authenticated';
    r := r || case when v_n = 0 and (select count(*) from public.compras_pagamentos where conta_fixa_id = v_cf) = 1 and (select cancelado_em is not null from public.compras_pagamentos where id = v_linha)
      then 'OK    a linha que uma pessoa tirou não nasce de novo' else '<< FALHA recriou a linha tirada ' || v_n end || E'\n';
    begin perform public.cartao_linha_valor(v_linha, 12);
      r := r || '<< FALHA corrigiu valor de linha tirada' || E'\n'; exception when sqlstate 'CC010' then r := r || 'OK    linha tirada não tem o valor corrigido' || E'\n'; end;

    -- o valor muda: corrigir o valor da linha
    j := public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ Assinatura que muda', 'empresa', 'ACN', 'credor_nome', 'ZZ Dólar', 'valor', '10', 'valor_muda', true, 'dia_vencimento', 1,
      'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true, 'cartao_id', v_cart));
    v_cf2 := (j->>'id')::uuid;
    select g.id into v_linha2 from public.compras_pagamentos g where g.conta_fixa_id = v_cf2 and g.conta_fixa_mes = v_mes;
    j := public.cartao_linha_valor(v_linha2, 12.34);
    r := r || case when (j->>'antes')::numeric = 10 and exists (select 1 from public.compras_pagamentos_valores v where v.pagamento_id = v_linha2 and v.valor = 12.34 and v.parcelas_valores = array[12.34])
      then 'OK    corrigir o valor da linha (10 para 12,34), no total e na parcela' else '<< FALHA corrigir valor ' || j::text end || E'\n';
    -- (B) o valor visto: com o valor errado recusa, com o certo corrige (e não mexe no valor, que a leitura abaixo confere)
    begin perform public.cartao_linha_valor(v_linha2, 15, 99);
      r := r || '<< FALHA corrigiu com o valor visto errado' || E'\n'; exception when sqlstate 'CC030' then r := r || 'OK    valor visto diferente do da linha: recusa, sem sobrescrever (CC030)' || E'\n'; end;
    j := public.cartao_linha_valor(v_linha2, 12.34, 12.34);
    r := r || case when (j->>'ok')::boolean and (select v.valor from public.compras_pagamentos_valores v where v.pagamento_id = v_linha2) = 12.34 then 'OK    valor visto igual ao da linha: aceita' else '<< FALHA valor visto igual ' || j::text end || E'\n';
    begin perform public.cartao_linha_valor(v_linha2, 0);
      r := r || '<< FALHA aceitou valor zero' || E'\n'; exception when sqlstate 'CC006' then r := r || 'OK    o valor corrigido tem de ser maior que zero' || E'\n'; end;
    begin perform public.cartao_linha_valor(v_compra, 12);
      r := r || '<< FALHA corrigiu linha que não é de assinatura' || E'\n'; exception when sqlstate 'CA010' then r := r || 'OK    só a linha gerada por assinatura tem o valor corrigido por aqui' || E'\n'; end;

    -- (A) a conta que troca de forma de pagamento no mês não gera linha E título
    j := public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ Troca boleto', 'empresa', 'ACN', 'credor_nome', 'ZZ Troca', 'valor', '20', 'dia_vencimento', 1,
      'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true));
    v_cf4 := (j->>'id')::uuid;
    r := r || case when (j->>'gerados')::int = 1 and exists (select 1 from public.financeiro_titulos t where t.conta_fixa_id = v_cf4 and t.competencia = v_mes) then 'OK    a assinatura no boleto gera o título do mês' else '<< FALHA título da troca ' || j::text end || E'\n';
    execute 'reset role';
    update public.financeiro_contas_fixas set cartao_id = v_cart where id = v_cf4;
    v_n := public.financeiro_contas_fixas_gerar(null, v_cf4);
    r := r || case when v_n = 0 and not exists (select 1 from public.compras_pagamentos where conta_fixa_id = v_cf4) then 'OK    trocou de boleto para cartão no mês do título: a linha não nasce também' else '<< FALHA linha e título ' || v_n end || E'\n';
    update public.financeiro_contas_fixas set cartao_id = null where id = v_cf2;
    v_n := public.financeiro_contas_fixas_gerar(null, v_cf2);
    r := r || case when v_n = 0 and not exists (select 1 from public.financeiro_titulos t where t.conta_fixa_id = v_cf2 and t.competencia = v_mes) then 'OK    trocou de cartão para boleto no mês da linha: o título não nasce também' else '<< FALHA título e linha ' || v_n end || E'\n';
    update public.financeiro_contas_fixas set cartao_id = v_cart where id = v_cf2;
    execute 'set local role authenticated';

    -- a leitura das contas fixas traz a assinatura, o cartão e a última linha
    j := public.financeiro_contas_fixas_ler();
    r := r || case when exists (select 1 from jsonb_array_elements(j->'contas') c where c->>'id' = v_cf2::text and (c->>'assinatura')::boolean and c->>'cartao_id' = v_cart::text and c->>'cartao' = 'ZZ E1'
        and (c->'ultimo_cartao'->>'valor')::numeric = 12.34 and (c->'ultimo_cartao'->>'mes')::date = v_mes)
      then 'OK    a leitura traz assinatura, cartão e a última linha da fatura' else '<< FALHA leitura' end || E'\n';

    -- fatura fechada: nada nasce nela nem a linha muda
    v_ult := extract(day from (v_mes + interval '1 month' - interval '1 day'))::int;
    v_fecha := v_mes + (least(10, v_ult) - 1);
    if v_fecha <= v_hoje then
      j := public.cartao_fatura_fechar(v_cart, v_mes);
      begin perform public.cartao_linha_valor(v_linha2, 20);
        r := r || '<< FALHA corrigiu linha de fatura fechada' || E'\n'; exception when sqlstate 'CC020' then r := r || 'OK    fatura fechada: o valor da linha não muda' || E'\n'; end;
      j := public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ Assinatura tardia', 'empresa', 'ACN', 'credor_nome', 'ZZ Tarde', 'valor', '5', 'dia_vencimento', 2,
        'inicio', '2026-12-01', 'rateio', v_rateio, 'assinatura', true, 'cartao_id', v_cart));
      v_cf3 := (j->>'id')::uuid;
      r := r || case when (j->>'gerados')::int = 0 and not exists (select 1 from public.compras_pagamentos where conta_fixa_id = v_cf3) then 'OK    fatura já fechada: a linha esperada não nasce nela' else '<< FALHA nasceu em fatura fechada' end || E'\n';
    else
      r := r || 'OK    (sem teste de fatura fechada: a fatura do mês ainda não fechou no banco)' || E'\n';
    end if;
  end if;

  execute 'reset role';
  r := r || case when not has_function_privilege('authenticated', 'public.financeiro_contas_fixas_gerar(date,uuid)', 'execute') and not has_function_privilege('authenticated', 'public.cartao_estorno_credito_tirado()', 'execute')
    then 'OK    a rotina e o gatilho continuam internos' else '<< FALHA direitos internos' end || E'\n';

  -- (C) as duas funções pegam a trava do fechamento da fatura
  r := r || case when pg_get_functiondef('public.cartao_linha_valor(uuid,numeric,numeric)'::regprocedure) like '%cartao_fatura:%'
      and pg_get_functiondef('public.financeiro_contas_fixas_gerar(date,uuid)'::regprocedure) like '%cartao_fatura:%'
    then 'OK    o gerador e a correção de valor usam a trava do fechamento da fatura' else '<< FALHA trava da fatura' end || E'\n';

  update public.auth_usuarios set abas_permitidas = abas_antes, ver_valores = ver_antes, perfil = perfil_antes where id = zz;
  total := (length(r) - length(replace(r, E'\n', '')));
  falhas := (length(r) - length(replace(r, '<< FALHA', ''))) / length('<< FALHA');
  raise exception E'TESTE ESTORNO E ASSINATURA: % conferencias, % falha(s)\n%\n--\n%', total, falhas,
    coalesce((select string_agg(l, E'\n') from unnest(string_to_array(r, E'\n')) l where l like '<<%'), 'sem falhas'), r;
end
$teste$;
