-- Ensaio do financeiro_ver_saldos.sql: rodar numa transação que se DESFAZ.
-- Como rodar: begin; set local lock_timeout = '3s'; <conteúdo do financeiro_ver_saldos.sql>; <este arquivo>; rollback;  (o relatório vem na mensagem de erro que começa com "ENSAIO")
do $t$
declare
  r text := '';
  v_admin uuid; v_fin uuid; v_fin_id uuid; v_conta public.contas_bancarias; v_ext public.conciliacao_extratos.id%type; n int; j jsonb; hist int;
begin
  select u.auth_id into v_admin from public.auth_usuarios u where u.perfil = 'Admin' and u.ativo and u.auth_id is not null limit 1;
  select u.auth_id, u.id into v_fin, v_fin_id from public.auth_usuarios u
   where u.ativo and u.auth_id is not null and u.perfil <> 'Admin' and coalesce(u.ver_valores, true)
     and coalesce(to_jsonb(u.abas_permitidas), '[]'::jsonb) ? 'financeiro' limit 1;
  select * into v_conta from public.contas_bancarias limit 1;
  if v_admin is null or v_fin is null or v_conta.id is null then raise exception 'ENSAIO: faltam dados (admin %, financeiro %, conta %)', v_admin is not null, v_fin is not null, v_conta.id is not null; end if;

  -- um extrato e um lançamento inventados, como dono do banco (só dentro do ensaio)
  insert into public.conciliacao_extratos (conta, conta_id, periodo_inicio, periodo_fim, saldo_final, arquivo_nome) values ('ZZENSAIO', v_conta.id, current_date - 1, current_date, 123.45, 'zz.ofx') returning id into v_ext;

  -- 1) Financeiro sem a marca: não vê extrato e a leitura do fluxo vem sem saldo
  perform set_config('request.jwt.claims', json_build_object('sub', v_fin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.conciliacao_extratos where id = v_ext;
  r := r || E'\n1 sem marca ve extrato: ' || n || case when n = 0 then ' OK' else ' FALHA' end;
  j := public.financeiro_fluxo_ler();
  r := r || E'\n2 sem marca fluxo: ver_saldos=' || (j ->> 'ver_saldos') || ' saldos=' || jsonb_array_length(j -> 'saldos') || ' extratos=' || jsonb_array_length(j -> 'extratos') || ' mov=' || jsonb_array_length(j -> 'movimentos')
         || case when (j ->> 'ver_saldos') = 'false' and jsonb_array_length(j -> 'saldos') = 0 and jsonb_array_length(j -> 'extratos') = 0 then ' OK' else ' FALHA' end;
  begin
    perform public.financeiro_fluxo_gravar(json_build_object('acao', 'saldo', 'conta_id', v_conta.id, 'dia', current_date, 'saldo', 10)::jsonb);
    r := r || E'\n3 sem marca grava saldo: GRAVOU FALHA';
  exception when sqlstate 'FL003' then r := r || E'\n3 sem marca grava saldo: recusado OK'; end;
  begin
    update public.auth_usuarios set ver_saldos = true where id = v_fin_id;
    get diagnostics n = row_count;
    r := r || E'\n4 sem marca marca a si mesmo: ' || n || ' linha(s)' || case when n = 0 then ' OK' else ' FALHA' end;
  exception when others then r := r || E'\n4 sem marca marca a si mesmo: recusado OK'; end;
  reset role;

  -- 2) o Admin marca a pessoa, e o histórico anota
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.auth_usuarios set ver_saldos = true where id = v_fin_id;
  get diagnostics n = row_count;
  r := r || E'\n5 Admin marca: ' || n || case when n = 1 then ' OK' else ' FALHA' end;
  reset role;
  select count(*) into hist from public.audit_log where entity_type = 'auth_usuarios' and entity_id = v_fin_id::text and field_name = 'ver_saldos';
  r := r || E'\n6 historico anota: ' || hist || case when hist >= 1 then ' OK' else ' FALHA' end;

  -- 3) com a marca: vê o extrato, o fluxo vem com saldo e grava saldo
  perform set_config('request.jwt.claims', json_build_object('sub', v_fin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.conciliacao_extratos where id = v_ext;
  r := r || E'\n7 com marca ve extrato: ' || n || case when n = 1 then ' OK' else ' FALHA' end;
  j := public.financeiro_fluxo_ler();
  r := r || E'\n8 com marca fluxo: ver_saldos=' || (j ->> 'ver_saldos') || ' extratos=' || jsonb_array_length(j -> 'extratos') || case when (j ->> 'ver_saldos') = 'true' and jsonb_array_length(j -> 'extratos') >= 1 then ' OK' else ' FALHA' end;
  begin
    perform public.financeiro_fluxo_gravar(json_build_object('acao', 'saldo', 'conta_id', v_conta.id, 'dia', current_date, 'saldo', 10)::jsonb);
    r := r || E'\n9 com marca grava saldo: OK';
  exception when others then r := r || E'\n9 com marca grava saldo: ' || sqlerrm || ' FALHA'; end;
  reset role;

  -- 4) Admin sem a marca vê (regra do Admin); a chave pública não executa a função
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := r || E'\n10 Admin: ' || public.pode_ver_saldos()::text || case when public.pode_ver_saldos() then ' OK' else ' FALHA' end;
  reset role;
  r := r || E'\n11 anon executa: ' || has_function_privilege('anon', 'public.pode_ver_saldos()', 'execute')::text || case when not has_function_privilege('anon', 'public.pode_ver_saldos()', 'execute') then ' OK' else ' FALHA' end;

  raise exception 'ENSAIO (tudo desfeito):%', r;
end
$t$;
