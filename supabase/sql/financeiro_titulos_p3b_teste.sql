-- Teste de financeiro_titulos_p3b.sql (P3b das contas a pagar, 11/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE P3B").
-- Centros de custo, conta bancária, orçamento e mês fechado são INVENTADOS (ZZTESTE-P3B-…); as gravações rodam como a conta de teste ZZTESTE.
-- O pagamento e o estorno são simulados direto na tabela (o caminho da porta de gravação, com aprovação por outra pessoa, já é testado na P2): o que se
-- prova aqui é o que o gatilho faz com eles. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; j jsonb; lin jsonb; n int; v_id uuid; v_id2 uuid; v_ids jsonb; v_cf uuid; v_cf2 uuid; v_carimbo text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  c1 uuid := gen_random_uuid(); c2 uuid := gen_random_uuid(); c3 uuid := gen_random_uuid(); cb uuid := gen_random_uuid();
  base jsonb; notas_antes int; nota_abertos_antes int;
begin
  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_av(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_avulso_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_cf(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_conta_fixa_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_tg(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_t(j jsonb, i uuid) returns jsonb language sql as $b$ select x from jsonb_array_elements(j -> 'titulos') x where (x ->> 'id')::uuid = i limit 1 $b$ $f$;

  -- ═══ o mundo de mentira ═══
  insert into public.centros_custo (id, codigo, nome, ativo, recebe_lancamento) values
    (c1, 'ZZTESTE-P3B-1', 'ZZ centro um', true, true), (c2, 'ZZTESTE-P3B-2', 'ZZ centro dois', true, true), (c3, 'ZZTESTE-P3B-3', 'ZZ só agrupa', true, false);
  insert into public.centros_custo_orcamento (centro_id, ano, mes, valor) values (c1, 2027, 3, 100);
  insert into public.contas_bancarias (id, empresa, apelido, banco_nome, tipo, ativo) values (cb, 'ACN', 'ZZ conta P3B', 'ZZ banco', 'corrente', true);
  select count(*) into notas_antes from public.financeiro_titulos where origem like 'nota%';
  select count(*) into nota_abertos_antes from public.financeiro_titulos where origem like 'nota%' and situacao = 'aberto';
  update public.auth_usuarios set ver_valores = true where id = zz;   -- a conta de teste não vê valores; aqui precisa (tudo é desfeito no fim)
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  base := jsonb_build_object('acao', 'lancar', 'empresa', 'ACN', 'credor_nome', 'ZZ IMOBILIARIA', 'credor_doc', '11.222.333/0001-81', 'descricao', 'ZZ aluguel de março',
    'valor', '90.00', 'vencimento', '2027-03-10', 'competencia', '2027-03-01', 'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 100)),
    'referente_tipo', 'op', 'referente_id', 'ZZ-OP-1', 'referente_descricao', 'OP ZZ-OP-1');

  -- ═══ 1) o aviso de saldo antes ═══
  j := public.centro_aviso_saldo(c1, 2027, 3);
  r := r || public.zz_ok(j ->> 'faixa_mes' = 'ok', 'antes da conta, o centro está ok no mês (' || coalesce(j ->> 'faixa_mes', 'nulo') || ')');

  -- ═══ 2) lançar uma conta ═══
  j := public.financeiro_titulo_avulso_gravar(base);
  v_id := (j -> 'ids' ->> 0)::uuid;
  r := r || public.zz_ok((j ->> 'ok')::boolean and jsonb_array_length(j -> 'ids') = 1, 'lança a conta avulsa');
  j := public.financeiro_titulos_ler(array[v_id]);
  lin := public.zz_t(j, v_id);
  r := r || public.zz_ok(lin ->> 'origem' = 'avulso' and lin ->> 'descricao' = 'ZZ aluguel de março' and (lin ->> 'valor')::numeric = 90 and lin ->> 'competencia' = '2027-03-01'
    and lin ->> 'credor_doc' = '11222333000181' and lin -> 'rateio' -> 0 ->> 'codigo' = 'ZZTESTE-P3B-1' and lin ->> 'referente_tipo' = 'op' and not (lin ->> 'antes_do_inicio')::boolean
    and lin ->> 'situacao' = 'aberto' and lin ->> 'criado_por' is not null, 'a leitura traz descrição, valor, competência, CNPJ só dígitos, o centro, o referente e quem lançou');
  j := public.centro_aviso_saldo(c1, 2027, 3);
  r := r || public.zz_ok(j ->> 'faixa_mes' = 'atencao' and (j ->> 'pct_mes')::numeric = 90, 'a conta em aberto conta como comprometido no aviso de saldo (90% do orçamento)');
  j := public.centro_custo_contas_a_pagar();
  r := r || public.zz_ok(exists (select 1 from jsonb_array_elements(j) x where (x ->> 'titulo_id')::uuid = v_id and (x ->> 'centro_custo_id')::uuid = c1 and (x ->> 'valor')::numeric = 90),
    'o painel do centro recebe a conta em aberto no centro dela');

  -- ═══ 3) parcelas e rateio ═══
  j := public.financeiro_titulo_avulso_gravar(base || jsonb_build_object('descricao', 'ZZ IPTU', 'valor', '100.00', 'vencimento', '2027-01-31', 'competencia', '2027-01-01', 'parcelas', 3,
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 60), jsonb_build_object('centro_custo_id', c2, 'percentual', 40)), 'referente_tipo', '', 'referente_id', ''));
  v_ids := j -> 'ids';
  j := public.financeiro_titulos_ler(array(select (x #>> '{}')::uuid from jsonb_array_elements(v_ids) x));
  select string_agg((x ->> 'vencimento') || '=' || (x ->> 'valor') || '@' || (x ->> 'competencia') || '#' || (x ->> 'parcela_n') || '/' || (x ->> 'parcelas_total'), ' ' order by x ->> 'vencimento') into s
    from jsonb_array_elements(j -> 'titulos') x;
  r := r || public.zz_ok(s = '2027-01-31=33.33@2027-01-01#1/3 2027-02-28=33.33@2027-02-01#2/3 2027-03-31=33.34@2027-03-01#3/3',
    'três parcelas mensais no mesmo dia (31 vira 28 em fevereiro), centavos na última, competência anda um mês (' || coalesce(s, 'nada') || ')');
  j := public.centro_custo_contas_a_pagar();
  select string_agg((x ->> 'valor'), '+' order by x ->> 'valor' desc) into s from jsonb_array_elements(j) x
   where (x ->> 'titulo_id') = (v_ids ->> 2);
  r := r || public.zz_ok(s = '20.01+13.33', 'o rateio 60/40 de R$ 33,34 dá 20,01 e 13,33 (o centavo que sobra vai para a parte maior) (' || coalesce(s, 'nada') || ')');

  -- ═══ 4) o que é recusado no lançar ═══
  s := public.zz_av(base || jsonb_build_object('rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 60), jsonb_build_object('centro_custo_id', c2, 'percentual', 30))));
  r := r || public.zz_ok(s = 'CP107', 'percentuais que não somam 100 (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 50), jsonb_build_object('centro_custo_id', c1, 'percentual', 50))));
  r := r || public.zz_ok(s = 'CP104', 'o mesmo centro duas vezes (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('rateio', '[]'::jsonb));
  r := r || public.zz_ok(s = 'CP101', 'sem centro de custo (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c3, 'percentual', 100))));
  r := r || public.zz_ok(s = 'CP106', 'centro que só agrupa (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('vencimento', '2026-11-30'));
  r := r || public.zz_ok(s = 'CP118', 'vencimento antes de 01/12/2026 (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('credor_doc', '1234567890'));
  r := r || public.zz_ok(s = 'CP113', 'CPF ou CNPJ com dígitos errados (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('valor', '0'));
  r := r || public.zz_ok(s = 'CP117', 'valor zero (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('empresa', ''));
  r := r || public.zz_ok(s = 'CP111', 'sem a empresa (nunca vira ACN) (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('parcelas', 40));
  r := r || public.zz_ok(s = 'CP124', 'mais de 36 parcelas (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('anexo', 'privado:outra-pasta/x.pdf'));
  r := r || public.zz_ok(s = 'CP123', 'anexo de outra pasta (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('referente_tipo', 'viagem'));
  r := r || public.zz_ok(s = 'CP122', 'referente de tipo que não existe (' || s || ')');

  -- ═══ 5) editar ═══
  j := public.financeiro_titulos_ler(array[v_id]); v_carimbo := public.zz_t(j, v_id) ->> 'atualizado_em';
  s := public.zz_av(base || jsonb_build_object('acao', 'editar', 'id', v_id, 'atualizado_em', v_carimbo, 'valor', '95.00'));
  r := r || public.zz_ok(s = 'CP143', 'mudar um valor já certo sem motivo é recusado (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('acao', 'editar', 'id', v_id, 'atualizado_em', '2020-01-01T00:00:00Z', 'valor', '95.00', 'motivo', 'reajuste do contrato'));
  r := r || public.zz_ok(s = 'CP004', 'carimbo velho é recusado (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('acao', 'editar', 'id', v_id, 'atualizado_em', v_carimbo));
  r := r || public.zz_ok(s = 'CP144', 'editar sem mudar nada é recusado (' || s || ')');
  j := public.financeiro_titulo_avulso_gravar(base || jsonb_build_object('acao', 'editar', 'id', v_id, 'atualizado_em', v_carimbo, 'valor', '95.00', 'motivo', 'reajuste do contrato'));
  j := public.financeiro_titulos_ler(array[v_id]); lin := public.zz_t(j, v_id);
  r := r || public.zz_ok((lin ->> 'valor')::numeric = 95 and (lin -> 'historico' -> -1 ->> 'texto') like '%valor de R$ 90,00 para R$ 95,00%reajuste do contrato%', 'com motivo o valor muda e o histórico diz de quanto para quanto');

  -- ═══ 6) a baixa vira a despesa do centro; o estorno a desfaz ═══
  execute 'reset role';
  update public.financeiro_titulos set programado_para = '2027-03-10', programado_conta_id = cb, aprovado_em = now(), situacao = 'pago', pago_em = '2027-03-09', pago_conta_id = cb,
         valor_pago = 33.34 + 1.00, juros = 1.00, comprovante = 'privado:contas-a-pagar/zz/comprovante.pdf', comprovante_nome = 'c.pdf', baixa_em = now(), baixa_por_id = zz
   where id = (v_ids ->> 2)::uuid;
  execute 'set local role authenticated';
  select string_agg(d.valor::text || '@' || d.data::text || '@' || coalesce(d.competencia::text, '') || '@' || coalesce(trim_scale(d.rateio_percentual)::text, ''), ' ' order by d.valor desc), count(*)
    into s, n from public.centro_custo_despesas d where d.titulo_id = (v_ids ->> 2)::uuid;
  r := r || public.zz_ok(n = 2 and s = '20.61@2027-03-09@2027-03-01@60 13.73@2027-03-09@2027-03-01@40',
    'pago, o título vira duas despesas no centro: o valor PAGO (com juros) dividido 60/40, no dia do pagamento e na competência (' || coalesce(s, 'nada') || ')');
  j := public.centro_custo_contas_a_pagar();
  r := r || public.zz_ok(not exists (select 1 from jsonb_array_elements(j) x where (x ->> 'titulo_id') = (v_ids ->> 2)), 'pago, sai do comprometido do painel');
  begin
    delete from public.centro_custo_despesas where titulo_id = (v_ids ->> 2)::uuid;
    r := r || public.zz_ok(false, 'a despesa que veio da conta a pagar foi apagada pela tela do centro');
  exception when others then
    r := r || public.zz_ok(sqlstate = 'CP121', 'a despesa que veio da conta a pagar não se apaga pela tela do centro (' || sqlstate || ')');
  end;
  begin
    update public.centro_custo_despesas set valor = 1 where titulo_id = (v_ids ->> 2)::uuid;
    r := r || public.zz_ok(false, 'a despesa que veio da conta a pagar foi mudada pela tela do centro');
  exception when others then
    r := r || public.zz_ok(sqlstate = 'CP121', 'nem se muda (' || sqlstate || ')');
  end;
  begin
    insert into public.centro_custo_despesas (centro_custo_id, valor, descricao, data, titulo_id) values (c1, 1, 'ZZ falsa', '2027-03-01', v_id);
    r := r || public.zz_ok(false, 'uma despesa com título foi criada à mão');
  exception when others then
    r := r || public.zz_ok(sqlstate = 'CP120', 'despesa com título não se cria à mão (' || sqlstate || ')');
  end;
  execute 'reset role';
  update public.financeiro_titulos set situacao = 'aberto', pago_em = null, pago_conta_id = null, valor_pago = null, juros = null, comprovante = null, comprovante_nome = null,
         baixa_em = null, baixa_por_id = null, programado_para = null, programado_conta_id = null, aprovado_em = null
   where id = (v_ids ->> 2)::uuid;
  r := r || public.zz_ok((select count(*) from public.centro_custo_despesas d where d.titulo_id = (v_ids ->> 2)::uuid) = 0, 'o estorno da baixa tira as despesas que ela gerou');

  -- ═══ 7) mês fechado ═══
  insert into public.centro_custo_fechamentos (ano, mes, fechado_por_nome) values (2027, 3, 'ZZ teste');
  execute 'set local role authenticated';
  s := public.zz_av(base || jsonb_build_object('descricao', 'ZZ em mês fechado'));
  r := r || public.zz_ok(s = 'CP130', 'não se lança conta em mês fechado (' || s || ')');
  j := public.financeiro_titulos_ler(array[v_id]); v_carimbo := public.zz_t(j, v_id) ->> 'atualizado_em';
  s := public.zz_tg(jsonb_build_object('acao', 'cancelar', 'id', v_id, 'atualizado_em', v_carimbo, 'motivo', 'teste de mês fechado'));
  r := r || public.zz_ok(s = 'CP130', 'não se cancela conta de mês fechado (' || s || ')');
  s := public.zz_av(base || jsonb_build_object('acao', 'editar', 'id', v_id, 'atualizado_em', v_carimbo, 'valor', '95.00', 'descricao', 'ZZ aluguel de março (contrato 12)'));
  r := r || public.zz_ok(s = 'ok', 'mudar só a descrição de conta de mês fechado vale (' || s || ')');
  execute 'reset role';
  delete from public.centro_custo_fechamentos where ano = 2027 and mes = 3 and fechado_por_nome = 'ZZ teste';
  execute 'set local role authenticated';

  -- ═══ 8) conta fixa ═══
  j := public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ internet', 'empresa', 'ACN', 'credor_nome', 'ZZ PROVEDOR', 'valor', '200.00',
    'valor_muda', false, 'dia_vencimento', 31, 'inicio', '2026-12-01', 'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c2, 'percentual', 100))));
  v_cf := (j ->> 'id')::uuid;
  r := r || public.zz_ok((j ->> 'ok')::boolean and (j ->> 'gerados')::int = 1 and j ->> 'numero' like 'CF-%', 'criar a conta fixa gera o título do mês na hora (' || coalesce(j ->> 'gerados', '?') || ')');
  select x.id into v_id2 from public.financeiro_titulos x where x.conta_fixa_id = v_cf;
  j := public.financeiro_titulos_ler(array[v_id2]); lin := public.zz_t(j, v_id2);
  r := r || public.zz_ok(lin ->> 'origem' = 'conta_fixa' and lin ->> 'vencimento' = '2026-12-31' and lin ->> 'competencia' = '2026-12-01' and lin ->> 'descricao' = 'ZZ internet — 12/2026'
    and (lin ->> 'valor')::numeric = 200 and not (lin ->> 'valor_a_confirmar')::boolean and lin ->> 'conta_fixa_numero' like 'CF-%', 'o título do mês: dia 31, competência, descrição com o mês e o número da conta fixa');
  execute 'reset role';
  n := public.financeiro_contas_fixas_gerar(null, null);
  r := r || public.zz_ok((select count(*) from public.financeiro_titulos x where x.conta_fixa_id = v_cf) = 1, 'gerar de novo no mesmo mês não repete');
  n := public.financeiro_contas_fixas_gerar('2027-02-01', v_cf);
  r := r || public.zz_ok(n = 1 and exists (select 1 from public.financeiro_titulos x where x.conta_fixa_id = v_cf and x.vencimento = '2027-02-28'), 'em fevereiro o dia 31 vira 28');
  execute 'set local role authenticated';
  j := public.financeiro_titulos_ler(array[v_id2]); v_carimbo := public.zz_t(j, v_id2) ->> 'atualizado_em';
  s := public.zz_tg(jsonb_build_object('acao', 'cancelar', 'id', v_id2, 'atualizado_em', v_carimbo, 'motivo', 'pago no cartão'));
  execute 'reset role';
  n := public.financeiro_contas_fixas_gerar(null, v_cf);
  r := r || public.zz_ok(s = 'ok' and n = 0 and (select count(*) from public.financeiro_titulos x where x.conta_fixa_id = v_cf and x.competencia = '2026-12-01') = 1,
    'o título do mês que uma pessoa cancelou não volta');
  execute 'set local role authenticated';

  -- conta que muda de valor
  j := public.financeiro_conta_fixa_gravar(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ energia', 'empresa', 'DETECH', 'credor_nome', 'ZZ ENERGIA', 'valor', '500.00',
    'valor_muda', true, 'dia_vencimento', 20, 'inicio', '2026-12-01', 'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 100))));
  v_cf2 := (j ->> 'id')::uuid;
  select x.id into v_id2 from public.financeiro_titulos x where x.conta_fixa_id = v_cf2;
  j := public.financeiro_titulos_ler(array[v_id2]); lin := public.zz_t(j, v_id2); v_carimbo := lin ->> 'atualizado_em';
  r := r || public.zz_ok((lin ->> 'valor_a_confirmar')::boolean and (lin ->> 'valor')::numeric = 500, 'a conta que muda nasce com "valor a confirmar"');
  s := public.zz_tg(jsonb_build_object('acao', 'programar', 'id', v_id2, 'atualizado_em', v_carimbo, 'programado_para', '2026-12-20', 'conta_id', (select id from public.contas_bancarias where empresa = 'DETECH' and ativo limit 1)));
  r := r || public.zz_ok(s in ('CP131', 'CP054'), 'não se programa antes de confirmar o valor (' || s || ')');
  execute 'reset role';
  insert into public.contas_bancarias (empresa, apelido, banco_nome, tipo, ativo) values ('DETECH', 'ZZ conta DETECH', 'ZZ banco', 'corrente', true);
  execute 'set local role authenticated';
  s := public.zz_tg(jsonb_build_object('acao', 'programar', 'id', v_id2, 'atualizado_em', v_carimbo, 'programado_para', '2026-12-20', 'conta_id', (select id from public.contas_bancarias where apelido = 'ZZ conta DETECH')));
  r := r || public.zz_ok(s = 'CP131', 'com conta da empresa certa, o "valor a confirmar" ainda trava a programação (' || s || ')');
  j := public.financeiro_titulo_avulso_gravar(jsonb_build_object('acao', 'editar', 'id', v_id2, 'atualizado_em', v_carimbo, 'empresa', 'DETECH', 'credor_nome', 'ZZ ENERGIA',
    'descricao', lin ->> 'descricao', 'valor', '612.40', 'vencimento', '2026-12-20', 'competencia', '2026-12-01', 'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 100))));
  j := public.financeiro_titulos_ler(array[v_id2]); lin := public.zz_t(j, v_id2);
  r := r || public.zz_ok(not (lin ->> 'valor_a_confirmar')::boolean and (lin ->> 'valor')::numeric = 612.40 and (lin -> 'historico' -> -1 ->> 'texto') like '%valor confirmado%',
    'confirmar o valor não pede motivo e tira a marca');
  execute 'reset role';
  n := public.financeiro_contas_fixas_gerar('2027-01-01', v_cf2);
  r := r || public.zz_ok(exists (select 1 from public.financeiro_titulos x where x.conta_fixa_id = v_cf2 and x.competencia = '2027-01-01' and x.valor = 612.40 and x.valor_a_confirmar),
    'o mês seguinte nasce com o último valor confirmado (612,40), a confirmar');
  execute 'set local role authenticated';

  -- o que é recusado na conta fixa
  s := public.zz_cf(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ x', 'empresa', 'ACN', 'credor_nome', 'ZZ', 'valor', '10', 'dia_vencimento', 32, 'inicio', '2026-12-01',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 100))));
  r := r || public.zz_ok(s in ('CP115', 'CP152'), 'dia 32 é recusado (' || s || ')');
  s := public.zz_cf(jsonb_build_object('acao', 'criar', 'descricao', 'ZZ antiga', 'empresa', 'ACN', 'credor_nome', 'ZZ', 'valor', '10', 'dia_vencimento', 5, 'inicio', '2026-11-01',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 100))));
  r := r || public.zz_ok(s = 'CP153', 'primeiro mês antes de 12/2026 é recusado (' || s || ')');
  j := public.financeiro_contas_fixas_ler(); lin := (select x from jsonb_array_elements(j -> 'contas') x where (x ->> 'id')::uuid = v_cf);
  s := public.zz_cf(jsonb_build_object('acao', 'desativar', 'id', v_cf, 'atualizado_em', lin ->> 'atualizado_em'));
  r := r || public.zz_ok(s = 'CP151', 'desativar sem motivo é recusado (' || s || ')');
  s := public.zz_cf(jsonb_build_object('acao', 'desativar', 'id', v_cf, 'atualizado_em', lin ->> 'atualizado_em', 'motivo', 'trocamos de provedor'));
  execute 'reset role';
  n := public.financeiro_contas_fixas_gerar('2027-04-01', v_cf);
  r := r || public.zz_ok(s = 'ok' and n = 0, 'desativada, a conta fixa não gera mais');
  execute 'set local role authenticated';
  r := r || public.zz_ok(lin ->> 'rateio' like '%ZZTESTE-P3B-2%' and (lin ->> 'titulos')::int >= 2 and lin -> 'ultimo' ->> 'competencia' is not null, 'a lista das contas fixas traz o centro, o total de títulos e o último');
  begin
    insert into public.financeiro_contas_fixas (descricao, empresa, credor_nome, valor, dia_vencimento, inicio, rateio) values ('ZZ direto', 'ACN', 'ZZ', 1, 1, '2026-12-01', '[]');
    r := r || public.zz_ok(false, 'gravação direta na tabela das contas fixas foi aceita');
  exception when others then
    r := r || public.zz_ok(sqlstate = '42501', 'gravação direta na tabela das contas fixas é recusada (' || sqlstate || ')');
  end;

  -- ═══ 9) "Conferir com as notas" não mexe nas contas avulsas ═══
  j := public.financeiro_titulos_refazer();
  r := r || public.zz_ok((select count(*) from public.financeiro_titulos where origem = 'avulso' and situacao = 'aberto' and chave like 'avulso:%') = 4
    and (select count(*) from public.financeiro_titulos where origem like 'nota%') = notas_antes, 'refazer pelas notas deixa as contas avulsas como estão e não cria título de nota a mais');

  -- ═══ 10) quem não é do Financeiro ═══
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb, perfil = 'Compras', ver_valores = false where id = zz;
  execute 'set local role authenticated';
  s := public.zz_av(base);
  r := r || public.zz_ok(s = 'CP001', 'sem a aba Financeiro não lança conta (' || s || ')');
  s := public.zz_cf(jsonb_build_object('acao', 'criar'));
  r := r || public.zz_ok(s = 'CP001', 'nem conta fixa (' || s || ')');
  j := public.centro_custo_contas_a_pagar();
  r := r || public.zz_ok(jsonb_array_length(j) > 0 and not exists (select 1 from jsonb_array_elements(j) x where x ->> 'valor' is not null),
    'o Compras vê o comprometido no painel do centro, mas sem valor quando não vê valores');
  r := r || public.zz_ok(jsonb_array_length(public.financeiro_contas_fixas_ler() -> 'contas') = 0, 'o Compras não lê as contas fixas');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["almoxarifado"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  begin
    j := public.centro_custo_contas_a_pagar();
    r := r || public.zz_ok(false, 'quem não tem Financeiro, Relatórios nem Compras leu o comprometido');
  exception when others then
    r := r || public.zz_ok(sqlstate = 'CP001', 'quem não tem Financeiro, Relatórios nem Compras não lê o comprometido (' || sqlstate || ')');
  end;
  execute 'reset role';
  r := r || public.zz_ok((select count(*) from public.financeiro_titulos where origem like 'nota%' and situacao = 'aberto') = nota_abertos_antes, 'os títulos de nota em aberto não mudaram');

  raise exception E'TESTE P3B (tudo desfeito)\n%', r;
end
$teste$;
