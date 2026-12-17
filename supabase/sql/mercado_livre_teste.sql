-- Teste de mercado_livre.sql (17/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE MERCADO LIVRE"; o total e as falhas vêm na frente).
-- Roda como a conta de teste ZZTESTE com cartão e gastos INVENTADOS; usa um título de nota aberto e dois pedidos comprados de verdade SÓ dentro do ensaio.
do $teste$
declare
  r text := ''; j jsonb; l jsonb; total int; falhas int; abas_antes jsonb; ver_antes boolean; perfil_antes text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  v_c1 uuid; v_cart uuid; v_cart2 uuid; v_p1 uuid; v_p2 uuid; v_q1 uuid; v_q2 uuid; k1 text; k2 text; v_g uuid; v_g2 uuid; kg text; kg2 text; v_cob uuid;
  v_chave text; v_pag1 uuid;
begin
  select abas_permitidas, ver_valores, perfil into abas_antes, ver_antes, perfil_antes from public.auth_usuarios where id = zz;
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, ver_valores = true, perfil = 'Almoxarifado' where id = zz;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  select id into v_c1 from public.centros_custo order by id limit 1;

  -- dois pedidos comprados de um fornecedor só, sem pagamento nem nota: viram "Mercado Livre" dentro do ensaio
  select c.id, c.vencedora_id into v_p1, v_q1 from public.pcp_pedidos_compra c
   where c.status_compra in ('Comprado', 'Recebido') and c.vencedora_id is not null and coalesce(jsonb_array_length(c.vencedoras), 0) <= 1
     and not exists (select 1 from public.compras_pagamentos g where g.pedido_id = c.id and g.cancelado_em is null)
     and not exists (select 1 from public.compras_entregas_notas x where x.pedido_id = c.id and x.desligada_em is null)
     and not exists (select 1 from public.pcp_pedidos_compra_historico h where h.pedido_id = c.id and h.status_para = 'Comprado' and h.criado_em < '2026-12-10')
     and coalesce(c.vencedoras->0->>'cotacao_id', c.vencedora_id::text) = c.vencedora_id::text
   order by c.data_criacao desc nulls last limit 1;
  select c.id, c.vencedora_id into v_p2, v_q2 from public.pcp_pedidos_compra c
   where c.status_compra in ('Comprado', 'Recebido') and c.vencedora_id is not null and coalesce(jsonb_array_length(c.vencedoras), 0) <= 1 and c.id <> v_p1
     and not exists (select 1 from public.compras_pagamentos g where g.pedido_id = c.id and g.cancelado_em is null)
     and not exists (select 1 from public.compras_entregas_notas x where x.pedido_id = c.id and x.desligada_em is null)
     and not exists (select 1 from public.pcp_pedidos_compra_historico h where h.pedido_id = c.id and h.status_para = 'Comprado' and h.criado_em < '2026-12-10')
     and coalesce(c.vencedoras->0->>'cotacao_id', c.vencedora_id::text) = c.vencedora_id::text
   order by c.data_criacao desc nulls last limit 1;
  update public.pcp_cotacoes_fornecedores set fornecedor_nome = 'Mercado Livre' where id in (v_q1, v_q2);
  update public.pcp_pedidos_compra set empresa = 'ACN', data_criacao = '2026-12-10' where id in (v_p1, v_p2);
  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_para, criado_em) values (v_p1, 'avanco', 'Comprado', '2026-12-10 12:00-03'), (v_p2, 'avanco', 'Comprado', '2026-12-10 12:00-03');
  k1 := 'p:' || v_p1 || ':' || v_q1; k2 := 'p:' || v_p2 || ':' || v_q2;
  select t.chave into v_chave from public.financeiro_titulos t
   where t.origem = 'nota_sem_parcela' and t.situacao = 'aberto' and t.programado_para is null and public.compras_nota_valida(t.chave)
     and not exists (select 1 from public.compras_entregas_notas x where x.chave = t.chave)
   order by t.criado_em desc limit 1;

  execute 'set local role authenticated';
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ ML', '9998', 10, 17) returning id into v_cart;
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ ML 2', '9997', 10, 17) returning id into v_cart2;

  j := public.ml_ler();
  r := r || case when (select count(*) from jsonb_array_elements(j->'compras') x where x->>'compra' in (k1, k2) and x->>'forma' is null) = 2
    then 'OK    pedido de fornecedor Mercado Livre aparece mesmo sem forma informada' else '<< FALHA pedidos não apareceram' end || E'\n';
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, k2)));
    r := r || '<< FALHA juntou sem forma de pagamento' || E'\n';
  exception when sqlstate 'ML004' then r := r || 'OK    juntar pede a forma de pagamento de todas' || E'\n'; end;

  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_p1, 'cotacao_id', v_q1, 'forma', 'pix', 'mercado_livre', true, 'valor', '80'));
  v_pag1 := (j->>'id')::uuid;
  r := r || case when (select mercado_livre from public.compras_pagamentos where id = v_pag1) then 'OK    a marca Mercado Livre vale no Pix' else '<< FALHA marca no pix' end || E'\n';
  perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_p2, 'cotacao_id', v_q2, 'forma', 'credito', 'cartao_id', v_cart, 'dia_compra', '2026-12-10', 'valor', '20'));
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, k2)));
    r := r || '<< FALHA juntou pix com cartão' || E'\n';
  exception when sqlstate 'ML005' then r := r || 'OK    não junta formas diferentes' || E'\n'; end;
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_p1, 'cotacao_id', v_q1, 'forma', 'credito', 'cartao_id', v_cart2, 'dia_compra', '2026-12-10', 'valor', '80', 'anterior_id', v_pag1, 'motivo', 'era no cartão'));
  v_pag1 := (j->>'id')::uuid;
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, k2)));
    r := r || '<< FALHA juntou dois cartões' || E'\n';
  exception when sqlstate 'ML005' then r := r || 'OK    não junta dois cartões' || E'\n'; end;
  perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_p1, 'cotacao_id', v_q1, 'forma', 'credito', 'cartao_id', v_cart, 'dia_compra', '2026-12-10', 'valor', '80', 'anterior_id', v_pag1, 'motivo', 'cartão certo'));
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1)));
    r := r || '<< FALHA juntou uma só' || E'\n';
  exception when sqlstate 'ML001' then r := r || 'OK    juntar pede duas ou mais' || E'\n'; end;
  j := public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, k2), 'identificacao', 'ZZ 123'));
  v_cob := (j->>'id')::uuid;
  j := public.ml_ler();
  r := r || case when (select count(*) from jsonb_array_elements(j->'compras') x where x->>'compra' in (k1, k2) and x->'cobranca'->>'identificacao' = 'ZZ 123') = 2
    then 'OK    as duas ficam na mesma cobrança' else '<< FALHA cobrança não apareceu' end || E'\n';
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, k2)));
    r := r || '<< FALHA juntou o que já estava junto' || E'\n';
  exception when sqlstate 'ML006' then r := r || 'OK    não entra em duas cobranças' || E'\n'; end;
  perform public.ml_cobranca_desfazer(v_cob);
  begin
    perform public.ml_cobranca_desfazer(v_cob);
    r := r || '<< FALHA desfez duas vezes' || E'\n';
  exception when sqlstate 'ML007' then r := r || 'OK    desfaz uma vez só' || E'\n'; end;

  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ estorno Mercado Livre', 'cartao_id', v_cart, 'dia_compra', '2026-12-10', 'valor', '5', 'estorno', true,
    'mercado_livre', true, 'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100))));
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, 'g:' || (j->>'id'))));
    r := r || '<< FALHA juntou estorno' || E'\n';
  exception when sqlstate 'ML003' then r := r || 'OK    estorno não entra na cobrança' || E'\n'; end;

  begin
    perform public.ml_sem_nota_gravar(k1, 'x');
    r := r || '<< FALHA motivo curto' || E'\n';
  exception when sqlstate 'ML008' then r := r || 'OK    sem nota pede o motivo' || E'\n'; end;
  perform public.ml_sem_nota_gravar(k1, 'vendedor pessoa física');
  j := public.ml_ler();
  select x into l from jsonb_array_elements(j->'compras') x where x->>'compra' = k1;
  r := r || case when l->'sem_nota'->>'motivo' = 'vendedor pessoa física' then 'OK    o motivo fica na compra' else '<< FALHA motivo ' || coalesce(l::text, '?') end || E'\n';

  -- a nota ligada a um pedido pago no cartão: o título sai
  j := public.ml_notas_candidatas(k1, (select n.numero::text from public.fiscal_entradas n where n.chave = v_chave));
  r := r || case when exists (select 1 from jsonb_array_elements(j->'candidatas') x where x->>'chave' = v_chave) then 'OK    a busca pelo número acha a nota' else '<< FALHA busca' end || E'\n';
  perform public.ml_nota_ligar(jsonb_build_object('compra', k1, 'chave', v_chave));
  execute 'set constraints all immediate'; execute 'set constraints all deferred';
  execute 'reset role';
  r := r || case when exists (select 1 from public.financeiro_titulos where chave = v_chave and cancelado_origem = 'cartao') and not exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto')
    then 'OK    nota ligada a compra no cartão: o título sai das contas a pagar' else '<< FALHA título continua' end || E'\n';
  r := r || case when exists (select 1 from public.compras_entregas_notas where pedido_id = v_p1 and chave = v_chave and desligada_em is null) then 'OK    a ligação do pedido é a mesma da conferência nota x pedido' else '<< FALHA ligação' end || E'\n';
  execute 'set local role authenticated';
  j := public.ml_ler();
  select x into l from jsonb_array_elements(j->'compras') x where x->>'compra' = k1;
  r := r || case when jsonb_array_length(l->'notas') = 1 and l->'sem_nota' = 'null'::jsonb and l->'notas'->0->'titulos'->0->>'no_cartao' = 'true'
    then 'OK    a compra mostra a nota, o título que saiu, e o motivo some' else '<< FALHA leitura da nota ' || coalesce(l::text, '?') end || E'\n';
  j := public.ml_notas_candidatas(k1, '');
  r := r || case when not exists (select 1 from jsonb_array_elements(j->'candidatas') x where x->>'chave' = v_chave) then 'OK    a nota já ligada a esta compra não volta na lista' else '<< FALHA candidata repetida' end || E'\n';
  begin
    perform public.ml_nota_ligar(jsonb_build_object('acao', 'desligar', 'compra', k1, 'chave', v_chave, 'motivo', 'x'));
    r := r || '<< FALHA desligou sem motivo' || E'\n';
  exception when sqlstate 'CN031' then r := r || 'OK    desligar pede o motivo' || E'\n'; end;
  perform public.ml_nota_ligar(jsonb_build_object('acao', 'desligar', 'compra', k1, 'chave', v_chave, 'motivo', 'nota errada'));
  execute 'set constraints all immediate'; execute 'set constraints all deferred';
  execute 'reset role';
  r := r || case when exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    desligada a nota, o título volta' else '<< FALHA título não voltou' end || E'\n';

  -- o gasto lançado à mão
  execute 'set local role authenticated';
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ peças', 'fornecedor', 'Mercado Livre', 'cartao_id', v_cart, 'dia_compra', '2026-12-10', 'valor', '30',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100))));
  v_g := (j->>'id')::uuid; kg := 'g:' || v_g;
  perform public.ml_nota_ligar(jsonb_build_object('compra', kg, 'chave', v_chave));
  execute 'set constraints all immediate'; execute 'set constraints all deferred';
  execute 'reset role';
  r := r || case when not exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    gasto à mão com nota: o título sai' else '<< FALHA gasto não tirou' end || E'\n';
  execute 'set local role authenticated';
  perform public.compra_pagamento_cancelar(v_g, 'lançado errado');
  execute 'set constraints all immediate'; execute 'set constraints all deferred';
  execute 'reset role';
  r := r || case when exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    gasto cancelado: o título volta' else '<< FALHA não voltou depois de cancelar o gasto' end || E'\n';
  execute 'set local role authenticated';
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ peças de novo', 'fornecedor', 'Mercado Livre', 'cartao_id', v_cart, 'dia_compra', '2026-12-10', 'valor', '30',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100))));
  v_g2 := (j->>'id')::uuid; kg2 := 'g:' || v_g2;
  perform public.ml_nota_ligar(jsonb_build_object('compra', kg2, 'chave', v_chave));
  execute 'set constraints all immediate'; execute 'set constraints all deferred';
  execute 'reset role';
  r := r || case when not exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    a ligação do gasto cancelado não atrapalha o lançamento novo' else '<< FALHA ligação velha segurou' end || E'\n';

  -- quem só tem o Compras: vê, justifica e liga a nota; juntar é do Financeiro
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  j := public.ml_ler();
  perform public.ml_sem_nota_gravar(k2, 'vendedor não emite nota');
  r := r || case when exists (select 1 from jsonb_array_elements(j->'compras') x where x->>'compra' = k2) and (select x->'notas'->0->'titulos' from jsonb_array_elements(j->'compras') x where x->>'compra' = kg2) = 'null'::jsonb
    then 'OK    o Compras vê as compras, sem os títulos a pagar' else '<< FALHA leitura do Compras' end || E'\n';
  begin
    perform public.ml_cobranca_juntar(jsonb_build_object('compras', jsonb_build_array(k1, k2)));
    r := r || '<< FALHA Compras juntou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    juntar é só do Financeiro' || E'\n'; end;
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["producao"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.ml_ler();
    r := r || '<< FALHA leu sem a aba' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    sem a aba não lê' || E'\n'; end;
  r := r || case when (select count(*) from public.ml_cobrancas) + (select count(*) from public.ml_notas) + (select count(*) from public.ml_sem_nota) = 0
    then 'OK    nem lê as tabelas' else '<< FALHA tabela aberta' end || E'\n';
  execute 'reset role';

  r := r || case when not has_function_privilege('anon', 'public.ml_ler()', 'execute') and not has_function_privilege('anon', 'public.ml_nota_ligar(jsonb)', 'execute')
       and not has_function_privilege('authenticated', 'public.ml_linhas()', 'execute') and not has_function_privilege('authenticated', 'public.cartao_nota_coberta(text)', 'execute')
       and not has_table_privilege('authenticated', 'public.ml_notas', 'insert') and not has_table_privilege('anon', 'public.ml_notas', 'select')
    then 'OK    a chave pública não entra, gravar é só pelas funções e o resto é interno' else '<< FALHA direitos' end || E'\n';

  update public.auth_usuarios set abas_permitidas = abas_antes, ver_valores = ver_antes, perfil = perfil_antes where id = zz;
  total := (length(r) - length(replace(r, E'\n', '')));
  falhas := (length(r) - length(replace(r, '<< FALHA', ''))) / length('<< FALHA');
  raise exception E'TESTE MERCADO LIVRE: % conferencias, % falha(s)\n%\n--\n%', total, falhas,
    coalesce((select string_agg(x, E'\n') from unnest(string_to_array(r, E'\n')) x where x like '<<%'), 'sem falhas'), r;
end
$teste$;
