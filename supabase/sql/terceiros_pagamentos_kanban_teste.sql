-- TESTE DAS REGRAS DO BANCO — Pagamentos de terceiros no Financeiro (02/12/2026): o cartão, pedir, mover, devolver, cancelar e a cópia dos pedidos que eram demanda.
-- Mesmo método dos testes de Serviços de terceiros: roda inteiro no execute_sql (projeto qgemelnuqdilnggxmrdw); cada pessoa (Admin, quem tem a aba Financeiro, um comum) age pelo papel
-- "authenticated" com o crachá dela. O relatório vem NA MENSAGEM DE ERRO "TESTE ..." porque tudo é desfeito no fim: nada fica gravado.
-- Para testar ANTES de aplicar a migração, cole terceiros_pagamentos_kanban.sql no lugar marcado (vira parte da mesma transação e também é desfeita); depois de aplicada, deixe o lugar vazio.
-- Contadores que não voltam sozinhos: TS-00001 (`terceiros_servico_seq`) e PT-00001 (`terceiros_pagamento_seq`) — acertar com `setval` só enquanto não houver registro de verdade.
begin;

-- >>> MIGRAÇÃO EM ENSAIO (opcional): cole aqui o conteúdo de terceiros_pagamentos_kanban.sql <<<

create function pg_temp.como(p_auth uuid, p_sql text, p_sessao text default 'teste-pagamentos', p_papel text default 'authenticated') returns text language plpgsql as $f$
declare v text;
begin
  perform set_config('request.jwt.claims', json_strip_nulls(json_build_object('sub', p_auth::text, 'role', p_papel, 'session_id', p_sessao))::text, true);
  execute format('set local role %I', p_papel);
  begin
    execute p_sql into v;
  exception when others then
    v := 'ERRO ' || sqlstate || ': ' || sqlerrm;
  end;
  reset role;
  return v;
end $f$;

create function pg_temp.confere(p_nome text, p_cond boolean, p_detalhe text default null) returns void language plpgsql as $f$
begin
  perform set_config('pagamentos_teste.total', (coalesce(nullif(current_setting('pagamentos_teste.total', true), ''), '0')::int + 1)::text, true);
  if coalesce(p_cond, false) then
    perform set_config('pagamentos_teste.rel', coalesce(current_setting('pagamentos_teste.rel', true), '') || 'ok     ' || p_nome || E'\n', true);
  else
    perform set_config('pagamentos_teste.falhas', (coalesce(nullif(current_setting('pagamentos_teste.falhas', true), ''), '0')::int + 1)::text, true);
    perform set_config('pagamentos_teste.rel', coalesce(current_setting('pagamentos_teste.rel', true), '') || 'FALHA  ' || p_nome || coalesce('   >> ' || p_detalhe, '') || E'\n', true);
  end if;
end $f$;

create function pg_temp.recusou(v text, trecho text) returns boolean language sql as $f$
  select v like 'ERRO%' and position(lower(trecho) in lower(v)) > 0
$f$;

do $t$
declare
  adm uuid; fin uuid; com uuid; t_lav uuid; p1 uuid; ops uuid[]; v text; s_a uuid; s_b uuid; ids uuid[]; pg1 uuid; pg2 uuid; pg3 uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  pag text := '{"favorecido":"ZZTESTE PT Prestador","documento":"12345678000190","tipo":"servico","forma":"pix","vencimento":"2027-01-15","dados_pagamento":"Pix ZZTESTE","nota_fiscal":"1234","observacao":"ZZTESTE"}';
begin
  select auth_id into adm from public.auth_usuarios where perfil = 'Admin' and coalesce(ativo, false) and auth_id is not null order by id limit 1;
  select auth_id into fin from public.auth_usuarios where perfil <> 'Admin' and perfil not ilike 'gerente%' and coalesce(ativo, false) and auth_id is not null
     and coalesce(abas_permitidas, '[]'::jsonb) ? 'financeiro' order by id limit 1;
  select auth_id into com from public.auth_usuarios where perfil <> 'Admin' and perfil not ilike 'gerente%' and coalesce(ativo, false) and auth_id is not null and lower(email) not like '%@teste.acn.invalid'
     and jsonb_array_length(coalesce(abas_permitidas, '[]'::jsonb)) > 0 and not (coalesce(abas_permitidas, '[]'::jsonb) ? 'financeiro') order by id limit 1;
  select id into t_lav from public.terceiros_tipos where nome_norm = 'lavagem' and not usa_ordem_em_lote;
  select array_agg(id order by opl) into ops from (select id, opl from public.oples where excluida_em is null order by opl limit 4) q;
  perform pg_temp.confere('00 pessoas (Admin, Financeiro, comum), o tipo Lavagem e OPs reais', adm is not null and fin is not null and com is not null and t_lav is not null and ops is not null,
    format('adm=%s fin=%s com=%s lav=%s', adm, fin, com, t_lav));
  if adm is null or fin is null or com is null or t_lav is null or ops is null then raise exception E'TESTE ABORTADO\n%', current_setting('pagamentos_teste.rel', true); end if;
  insert into public.terceiros_prestadores (nome, nome_norm, cnpj_cpf) values ('ZZTESTE PT Prestador', 'zzteste pt prestador', '12345678000190') returning id into p1;

  -- ── a forma do banco ──────────────────────────────────────────────────────────────────────────────────────────────────────
  perform pg_temp.confere('N1 as duas tabelas e as três funções existem; a chave pública não executa nada',
    to_regclass('public.terceiros_pagamentos') is not null and to_regclass('public.terceiros_pagamento_anexos') is not null
    and has_function_privilege('authenticated', 'public.terceiros_pagamento_mover(uuid, text, text, jsonb)', 'execute')
    and has_function_privilege('authenticated', 'public.terceiros_pagamento_cancelar(uuid, text)', 'execute')
    and not has_function_privilege('anon', 'public.terceiros_pagamento_mover(uuid, text, text, jsonb)', 'execute')
    and not has_function_privilege('anon', 'public.terceiros_pagamento_cancelar(uuid, text)', 'execute')
    and not has_function_privilege('anon', 'public.terceiros_pagamento_pedir(uuid[], jsonb)', 'execute'));
  perform pg_temp.confere('N2 o cartão só se lê: quem entrou não escreve direto',
    has_table_privilege('authenticated', 'public.terceiros_pagamentos', 'select') and not has_table_privilege('authenticated', 'public.terceiros_pagamentos', 'insert')
    and not has_table_privilege('authenticated', 'public.terceiros_pagamentos', 'update') and not has_table_privilege('authenticated', 'public.terceiros_pagamentos', 'delete')
    and not has_table_privilege('anon', 'public.terceiros_pagamentos', 'select'));
  perform pg_temp.confere('N3 a cópia dos pedidos que eram demanda: cada um entrou com o MESMO id, e o serviço continua ligado',
    (select count(*) from public.demandas_avulsas d where d.origem = 'terceiros_servicos' and d.pagamento_terceiro is not null and exists (select 1 from public.terceiros_servicos s where s.pagamento_demanda_id = d.id))
      = (select count(*) from public.terceiros_pagamentos g where g.id in (select d.id from public.demandas_avulsas d where d.origem = 'terceiros_servicos'))
    and not exists (select 1 from public.terceiros_servicos s where s.pagamento_demanda_id is not null and not exists (select 1 from public.terceiros_pagamentos g where g.id = s.pagamento_demanda_id)),
    (select count(*)::text from public.terceiros_pagamentos));

  -- ── pedir ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  v := pg_temp.como(com, format($q$select public.terceiros_solicitar(%L, %L, p_ligacoes => %L::jsonb, p_prestador_id => %L::uuid)::text$q$, t_lav, 'ZZTESTE PT lavagem A',
        jsonb_build_array(jsonb_build_object('tipo', 'op', 'id', ops[1]))::text, p1));
  s_a := (v::jsonb -> 'servicos' -> 0 ->> 'id')::uuid;
  v := pg_temp.como(com, format($q$select public.terceiros_solicitar(%L, %L, p_ligacoes => %L::jsonb, p_prestador_id => %L::uuid)::text$q$, t_lav, 'ZZTESTE PT lavagem B',
        jsonb_build_array(jsonb_build_object('tipo', 'op', 'id', ops[2]))::text, p1));
  s_b := (v::jsonb -> 'servicos' -> 0 ->> 'id')::uuid;
  perform pg_temp.como(com, format($q$select public.terceiros_realizar(%L::uuid[], %L::date, 100::numeric, 'solicitado')::text$q$, array[s_a], hoje));
  perform pg_temp.como(com, format($q$select public.terceiros_realizar(%L::uuid[], %L::date, 250.50::numeric, 'solicitado')::text$q$, array[s_b], hoje));
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_pedir(%L::uuid[], %L::jsonb)::text$q$, array[s_a, s_b], pag));
  perform pg_temp.confere('P1 quem pediu o serviço pede o pagamento: o banco soma (350,50), devolve o id do cartão e o número PT-', v not like 'ERRO%' and (v::jsonb ->> 'total')::numeric = 350.50
    and (v::jsonb ->> 'numero') like 'PT-%' and (v::jsonb ->> 'pagamento_id') = (v::jsonb ->> 'demanda_id'), v);
  pg1 := nullif(v::jsonb ->> 'pagamento_id', '')::uuid;
  perform pg_temp.confere('P2 o cartão nasceu Solicitado, com favorecido, documento, nota fiscal, vencimento, o resumo dos 2 serviços e o solicitante',
    (select status = 'solicitado' and favorecido = 'ZZTESTE PT Prestador' and documento = '12345678000190' and nota_fiscal = '1234' and vencimento = date '2027-01-15' and valor = 350.50
        and jsonb_array_length(resumo) = 2 and solicitante_id is not null and jsonb_array_length(historico) = 1 from public.terceiros_pagamentos where id = pg1));
  perform pg_temp.confere('P3 os dois serviços apontam para o cartão', (select count(*) from public.terceiros_servicos where pagamento_demanda_id = pg1) = 2);
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_pedir(%L::uuid[], %L::jsonb)::text$q$, array[s_a], pag));
  perform pg_temp.confere('P4 pedir de novo com o pedido em andamento: recusa', pg_temp.recusou(v, 'já foi pedido'), v);
  v := pg_temp.como(null, format($q$select public.terceiros_pagamento_pedir(%L::uuid[], %L::jsonb)::text$q$, array[s_a], pag), 'teste-anon', 'anon');
  perform pg_temp.confere('P5 a chave pública não chama', v like 'ERRO%', v);

  -- ── mover ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'solicitado', 'em_analise')::text$q$, pg1));
  perform pg_temp.confere('M1 quem não tem a aba Financeiro não move', pg_temp.recusou(v, 'Só o Financeiro') and v like 'ERRO 42501%', v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'programado', 'pago')::text$q$, pg1));
  perform pg_temp.confere('M2 coluna de partida errada (alguém mexeu antes): recusa TP002', v like 'ERRO TP002%', v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'solicitado', 'programado')::text$q$, pg1));
  perform pg_temp.confere('M3 Programado sem o dia: recusa', pg_temp.recusou(v, 'em que dia'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'solicitado', 'devolvido')::text$q$, pg1));
  perform pg_temp.confere('M4 Devolvido sem motivo: recusa', pg_temp.recusou(v, 'motivo'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'solicitado', 'pago', %L::jsonb)::text$q$, pg1, json_build_object('pago_em', to_char(hoje + 3, 'YYYY-MM-DD'))::text));
  perform pg_temp.confere('M5 pago com dia no futuro: recusa', pg_temp.recusou(v, 'futuro'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'solicitado', 'em_analise')::text$q$, pg1));
  perform pg_temp.confere('M6 o Financeiro leva para Em análise', v not like 'ERRO%' and (v::jsonb ->> 'status') = 'em_analise', v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'em_analise', 'programado', %L::jsonb)::text$q$, pg1, json_build_object('programado_para', to_char(hoje + 2, 'YYYY-MM-DD'))::text));
  perform pg_temp.confere('M7 Programado com o dia', v not like 'ERRO%' and (v::jsonb ->> 'programado_para') = to_char(hoje + 2, 'YYYY-MM-DD'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'programado', 'pago')::text$q$, pg1));
  perform pg_temp.confere('M8 Pago (dia padrão = hoje), com quem pagou', v not like 'ERRO%' and (v::jsonb ->> 'status') = 'pago' and (v::jsonb ->> 'pago_em') = to_char(hoje, 'YYYY-MM-DD') and (v::jsonb ->> 'pago_por') is not null, v);
  perform pg_temp.confere('M9 o histórico do serviço recebeu "Pagamento feito pelo Financeiro" nos dois serviços',
    (select count(*) from public.terceiros_servicos s where s.pagamento_demanda_id = pg1 and exists (select 1 from jsonb_array_elements(s.historico) e where e ->> 'acao' = 'pagamento_pago')) = 2);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'pago', 'programado', %L::jsonb)::text$q$, pg1, '{}'));
  perform pg_temp.confere('M10 reabrir um pago sem motivo: recusa', pg_temp.recusou(v, 'motivo'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'pago', 'solicitado')::text$q$, pg1));
  perform pg_temp.confere('M11 do Pago só se volta a Programado (transição fora da regra: TP003)', v like 'ERRO TP003%' or v like 'ERRO TP004%', v);
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_pedir(%L::uuid[], %L::jsonb)::text$q$, array[s_a], pag));
  perform pg_temp.confere('M12 o serviço de um pagamento PAGO não pede de novo', pg_temp.recusou(v, 'já foi pedido'), v);

  -- ── devolver e pedir de novo ──────────────────────────────────────────────────────────────────────────────────────────────
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'pago', 'programado', %L::jsonb)::text$q$, pg1, json_build_object('motivo', 'pagamento feito em duplicidade')::text));
  perform pg_temp.confere('D1 reabrir o pago com motivo volta a Programado', v not like 'ERRO%' and (v::jsonb ->> 'status') = 'programado' and (v::jsonb ->> 'pago_em') is null, v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'programado', 'devolvido', %L::jsonb)::text$q$, pg1, json_build_object('motivo', 'falta a nota fiscal')::text));
  perform pg_temp.confere('D2 devolver com motivo', v not like 'ERRO%' and (v::jsonb ->> 'status') = 'devolvido' and (v::jsonb ->> 'motivo_retorno') = 'falta a nota fiscal', v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'devolvido', 'em_analise')::text$q$, pg1));
  perform pg_temp.confere('D3 cartão devolvido não anda mais', v like 'ERRO TP003%', v);
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_pedir(%L::uuid[], %L::jsonb)::text$q$, array[s_a, s_b], pag));
  perform pg_temp.confere('D4 depois de devolvido, quem pediu pede de novo: nasce OUTRO cartão', v not like 'ERRO%' and (v::jsonb ->> 'pagamento_id')::uuid <> pg1, v);
  pg2 := nullif(v::jsonb ->> 'pagamento_id', '')::uuid;

  -- ── cancelar ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_cancelar(%L::uuid, 'a')::text$q$, pg2));
  perform pg_temp.confere('C1 cancelar sem motivo: recusa', pg_temp.recusou(v, 'motivo'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'solicitado', 'em_analise')::text$q$, pg2));
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_cancelar(%L::uuid, 'pedi sem querer')::text$q$, pg2));
  perform pg_temp.confere('C2 depois de Em análise, quem pediu não cancela (o Financeiro devolve)', pg_temp.recusou(v, 'Em "Solicitado"') or pg_temp.recusou(v, 'solicitado'), v);
  v := pg_temp.como(fin, format($q$select public.terceiros_pagamento_mover(%L::uuid, 'em_analise', 'solicitado')::text$q$, pg2));
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_cancelar(%L::uuid, 'pedi sem querer')::text$q$, pg2));
  perform pg_temp.confere('C3 em Solicitado, quem pediu cancela com motivo', v not like 'ERRO%' and (v::jsonb ->> 'status') = 'cancelado', v);
  v := pg_temp.como(com, format($q$select public.terceiros_pagamento_pedir(%L::uuid[], %L::jsonb)::text$q$, array[s_a, s_b], pag));
  perform pg_temp.confere('C4 depois de cancelado, pede de novo', v not like 'ERRO%', v);
  pg3 := nullif(v::jsonb ->> 'pagamento_id', '')::uuid;

  raise exception E'TESTE DAS REGRAS (Pagamentos de terceiros) — % verificações, % falha(s)\n%',
    coalesce(current_setting('pagamentos_teste.total', true), '0'), coalesce(nullif(current_setting('pagamentos_teste.falhas', true), ''), '0'), current_setting('pagamentos_teste.rel', true);
end $t$;
rollback;
