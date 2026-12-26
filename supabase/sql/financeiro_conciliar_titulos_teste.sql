-- Ensaio do financeiro_conciliar_titulos.sql: rodar numa transação que se DESFAZ, depois do financeiro_ver_saldos.sql.
-- begin; set local lock_timeout='3s'; <financeiro_ver_saldos.sql, se ainda não aplicado>; <financeiro_conciliar_titulos.sql>; <este arquivo>; rollback;
-- Tudo aqui é inventado (chaves ZZENSAIO) e desfeito; o relatório vem na mensagem de erro que começa com "ENSAIO".
do $t$
declare
  r text := '';
  v_admin uuid; v_fin uuid; v_fin_id uuid; v_conta public.contas_bancarias;
  t1 uuid; t2 uuid; t3 uuid; rc uuid; rp uuid; l1 uuid; l1b uuid; l2 uuid; l3 uuid; lr uuid; lp uuid;
  c1 timestamptz; j jsonb; n int; x record;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select u.auth_id into v_admin from public.auth_usuarios u where u.perfil = 'Admin' and u.ativo and u.auth_id is not null limit 1;
  select u.auth_id, u.id into v_fin, v_fin_id from public.auth_usuarios u
   where u.ativo and u.auth_id is not null and u.perfil not in ('Admin', 'Gerente administrativo') and coalesce(u.ver_valores, true)
     and coalesce(to_jsonb(u.abas_permitidas), '[]'::jsonb) ? 'financeiro' limit 1;
  select * into v_conta from public.contas_bancarias where ativo limit 1;
  if v_admin is null or v_fin is null or v_conta.id is null then raise exception 'ENSAIO: faltam dados (admin %, fin %, conta %)', v_admin is not null, v_fin is not null, v_conta.id is not null; end if;
  update public.auth_usuarios set ver_saldos = true where id = v_fin_id;

  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, entre_empresas, vencimento, valor, situacao, historico)
  values (v_conta.empresa, 'nota_parcela', 'ZZENSAIO-1', 1, 'ZZENSAIO FORNECEDOR UM', false, v_hoje, 100, 'aberto', '[]') returning id into t1;
  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, entre_empresas, vencimento, valor, situacao, historico, programado_para, aprovado_em)
  values (v_conta.empresa, 'nota_parcela', 'ZZENSAIO-2', 1, 'ZZENSAIO FORNECEDOR DOIS', false, v_hoje, 200, 'aberto', '[]', v_hoje, now()) returning id into t2;
  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, credor_nome, entre_empresas, vencimento, valor, situacao, historico)
  values (v_conta.empresa, 'nota_parcela', 'ZZENSAIO-3', 1, 'ZZENSAIO FORNECEDOR TRES', false, v_hoje, 100, 'aberto', '[]') returning id into t3;
  insert into public.financeiro_receber (empresa, origem, chave, parcela_n, cliente_nome, entre_empresas, nota_de_servico, vencimento, valor, situacao, onde, historico)
  values (v_conta.empresa, 'manual', 'ZZENSAIO-R1', 1, 'ZZENSAIO CLIENTE', false, false, v_hoje, 100, 'aberto', 'carteira', '[]') returning id into rc;
  insert into public.financeiro_receber (empresa, origem, chave, parcela_n, cliente_nome, entre_empresas, nota_de_servico, vencimento, valor, situacao, onde, historico)
  values (v_conta.empresa, 'manual', 'ZZENSAIO-R2', 1, 'ZZENSAIO CLIENTE DOIS', false, false, v_hoje, 100, 'aberto', 'carteira', '[]') returning id into rp;

  insert into public.conciliacao_lancamentos (conta, conta_id, chave, data, descricao, valor, status) values (v_conta.apelido, v_conta.id, 'ZZ1', v_hoje, 'ZZENSAIO UM', -100, 'pendente') returning id into l1;
  insert into public.conciliacao_lancamentos (conta, conta_id, chave, data, descricao, valor, status) values (v_conta.apelido, v_conta.id, 'ZZ1B', v_hoje, 'ZZENSAIO UM B', -100, 'pendente') returning id into l1b;
  insert into public.conciliacao_lancamentos (conta, conta_id, chave, data, descricao, valor, status) values (v_conta.apelido, v_conta.id, 'ZZ2', v_hoje, 'ZZENSAIO DOIS', -200, 'pendente') returning id into l2;
  insert into public.conciliacao_lancamentos (conta, conta_id, chave, data, descricao, valor, status) values (v_conta.apelido, v_conta.id, 'ZZ3', v_hoje, 'ZZENSAIO TRES', -110, 'pendente') returning id into l3;
  insert into public.conciliacao_lancamentos (conta, conta_id, chave, data, descricao, valor, status) values (v_conta.apelido, v_conta.id, 'ZZR', v_hoje, 'ZZENSAIO RECEBIDO', 90, 'pendente') returning id into lr;
  insert into public.conciliacao_lancamentos (conta, conta_id, chave, data, descricao, valor, status) values (v_conta.apelido, v_conta.id, 'ZZP', v_hoje, 'ZZENSAIO PARCIAL', 50, 'pendente') returning id into lp;

  -- 1) quem não é Admin nem gerente não baixa título sem aprovação
  perform set_config('request.jwt.claims', json_build_object('sub', v_fin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select atualizado_em into c1 from public.financeiro_titulos where id = t1;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', l1, 'tipo', 'titulo', 'alvo_id', t1, 'atualizado_em', c1)::jsonb);
    r := r || E'\n1 sem aprovação por não-gerente: PASSOU FALHA';
  exception when sqlstate 'CB012' then r := r || E'\n1 sem aprovação por não-gerente: recusado OK'; end;
  -- 2) o aprovado ele confirma, sem marca
  select atualizado_em into c1 from public.financeiro_titulos where id = t2;
  begin j := public.financeiro_conciliar(json_build_object('lancamento_id', l2, 'tipo', 'titulo', 'alvo_id', t2, 'atualizado_em', c1)::jsonb);
    select situacao, pago_sem_aprovacao, valor_pago, comprovante, comprovante_nome into x from public.financeiro_titulos where id = t2;
    if not exists (select 1 from public.financeiro_titulos q where q.id = t2 and q.pago_pelo_extrato) then r := r || E'\n2b marca pelo extrato: FALHA'; end if;
    r := r || E'\n2 aprovado: ' || x.situacao || ' sem_aprov=' || x.pago_sem_aprovacao || ' pago=' || x.valor_pago || ' comp=' || coalesce(x.comprovante, '-') || '/' || coalesce(x.comprovante_nome, '-')
      || case when x.situacao = 'pago' and not x.pago_sem_aprovacao and x.comprovante is null and x.comprovante_nome is null and (j ->> 'sem_aprovacao') = 'false' then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n2 aprovado: ' || sqlerrm || ' FALHA'; end;
  reset role;

  -- 3) o Admin confirma o não aprovado: baixa e marca
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select atualizado_em into c1 from public.financeiro_titulos where id = t1;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', l1, 'tipo', 'titulo', 'alvo_id', t1, 'atualizado_em', c1)::jsonb);
    select situacao, pago_sem_aprovacao, historico::text h into x from public.financeiro_titulos where id = t1;
    r := r || E'\n3 Admin não aprovado: ' || x.situacao || ' marca=' || x.pago_sem_aprovacao || ' extrato=' || (position('pelo extrato' in x.h) > 0) || ' SEM=' || (position('SEM aprovação' in x.h) > 0)
      || case when x.situacao = 'pago' and x.pago_sem_aprovacao and position('pelo extrato' in x.h) > 0 then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n3 Admin não aprovado: ' || sqlerrm || ' FALHA'; end;
  select status, gerou_baixa into x from public.conciliacao_lancamentos where id = l1;
  r := r || E'\n4 lançamento: ' || x.status || ' gerou_baixa=' || x.gerou_baixa || case when x.status = 'conciliado' and x.gerou_baixa then ' OK' else ' FALHA' end;
  -- 5) o mesmo título noutro lançamento: recusado
  select atualizado_em into c1 from public.financeiro_titulos where id = t1;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', l1b, 'tipo', 'titulo', 'alvo_id', t1, 'atualizado_em', c1)::jsonb);
    r := r || E'\n5 título em dois lançamentos: PASSOU FALHA';
  exception when sqlstate 'CB008' then r := r || E'\n5 título em dois lançamentos: recusado OK'; end;
  -- 6) a baixa normal de um não aprovado continua recusada (a marca do extrato não vaza)
  select atualizado_em into c1 from public.financeiro_titulos where id = t3;
  begin perform public.financeiro_titulo_gravar(json_build_object('acao', 'pagar', 'id', t3, 'atualizado_em', c1, 'conta_id', v_conta.id, 'pago_em', v_hoje, 'valor_pago', 100)::jsonb);
    r := r || E'\n6 baixa normal sem aprovação: PASSOU FALHA';
  exception when sqlstate 'CP081' then r := r || E'\n6 baixa normal sem aprovação: recusado OK'; end;
  -- 7) valor diferente sem explicar: recusado; com juros: passa
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', l3, 'tipo', 'titulo', 'alvo_id', t3, 'atualizado_em', c1)::jsonb);
    r := r || E'\n7 diferença sem explicar: PASSOU FALHA';
  exception when sqlstate 'CP085' then r := r || E'\n7 diferença sem explicar: recusado OK'; end;
  select atualizado_em into c1 from public.financeiro_titulos where id = t3;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', l3, 'tipo', 'titulo', 'alvo_id', t3, 'atualizado_em', c1, 'juros', 10)::jsonb);
    select situacao, valor_pago, juros into x from public.financeiro_titulos where id = t3;
    r := r || E'\n8 com juros: ' || x.situacao || ' ' || x.valor_pago || ' juros=' || x.juros || case when x.situacao = 'pago' and x.valor_pago = 110 and x.juros = 10 then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n8 com juros: ' || sqlerrm || ' FALHA'; end;
  -- 9) estorno: o lançamento volta a pendente e a marca sai
  select atualizado_em into c1 from public.financeiro_titulos where id = t1;
  begin perform public.financeiro_titulo_gravar(json_build_object('acao', 'estornar', 'id', t1, 'atualizado_em', c1, 'motivo', 'ensaio do estorno')::jsonb);
    select situacao, pago_sem_aprovacao into x from public.financeiro_titulos where id = t1;
    r := r || E'\n9 estorno: ' || x.situacao || ' marca=' || x.pago_sem_aprovacao || case when x.situacao <> 'pago' and not x.pago_sem_aprovacao then ' OK' else ' FALHA' end;
    select status, gerou_baixa into x from public.conciliacao_lancamentos where id = l1;
    r := r || E'\n10 lançamento depois do estorno: ' || x.status || case when x.status = 'pendente' and not x.gerou_baixa then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n9 estorno: ' || sqlerrm || ' FALHA'; end;
  -- 11) receber com imposto retido
  select atualizado_em into c1 from public.financeiro_receber where id = rc;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', lr, 'tipo', 'receber', 'alvo_id', rc, 'atualizado_em', c1, 'retido', 10)::jsonb);
    select situacao into x from public.financeiro_receber where id = rc;
    r := r || E'\n11 receber com retido: ' || x.situacao || case when x.situacao = 'recebido' then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n11 receber com retido: ' || sqlerrm || ' FALHA'; end;
  select atualizado_em into c1 from public.financeiro_receber where id = rp;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', lp, 'tipo', 'receber', 'alvo_id', rp, 'atualizado_em', c1)::jsonb);
    select situacao into x from public.financeiro_receber where id = rp;
    r := r || E'\n12 receber em parte: ' || x.situacao || case when x.situacao = 'aberto' then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n12 receber em parte: ' || sqlerrm || ' FALHA'; end;
  reset role;
  update public.financeiro_receber_baixas set estornada_em = now() where titulo_id = rc;
  select status into x from public.conciliacao_lancamentos where id = lr;
  r := r || E'\n13 estorno do recebimento solta o extrato: ' || x.status || case when x.status = 'pendente' then ' OK' else ' FALHA' end;

  -- 14) sem a marca de saldos: recusado; a chave pública não executa
  update public.auth_usuarios set ver_saldos = false where id = v_fin_id;
  perform set_config('request.jwt.claims', json_build_object('sub', v_fin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.financeiro_conciliar(json_build_object('lancamento_id', l1b, 'tipo', 'titulo', 'alvo_id', t2)::jsonb);
    r := r || E'\n14 sem "ver saldos": PASSOU FALHA';
  exception when sqlstate 'CB001' then r := r || E'\n14 sem "ver saldos": recusado OK'; end;
  reset role;
  r := r || E'\n15 anon executa: ' || has_function_privilege('anon', 'public.financeiro_conciliar(jsonb)', 'execute')::text
    || case when not has_function_privilege('anon', 'public.financeiro_conciliar(jsonb)', 'execute') then ' OK' else ' FALHA' end;
  raise exception 'ENSAIO (tudo desfeito):%', r;
end
$t$;
