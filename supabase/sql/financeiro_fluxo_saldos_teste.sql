-- Teste do saldo informado (fluxo de caixa). Tudo é desfeito: o relatório vem na mensagem de erro do fim. Usa a conta de teste (ZZTESTE) e um Admin ativo.
do $$
declare
  r text := ''; v_conta uuid; v_admin uuid; v_sem uuid; n int; v record;
begin
  select auth_id into v_admin from public.auth_usuarios where perfil = 'Admin' and ativo and auth_id is not null limit 1;
  select auth_id into v_sem from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' and case when jsonb_typeof(abas_permitidas) = 'array' then jsonb_array_length(abas_permitidas) > 0 and not abas_permitidas ? 'financeiro' else false end limit 1;
  insert into public.contas_bancarias (empresa, apelido, banco_nome, conta, tipo) values ('DETECH', 'ZZTESTE fluxo', 'ZZ', '0', 'corrente') returning id into v_conta;

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.financeiro_saldos_informados (conta_id, empresa, dia, saldo, criado_por_nome) values (v_conta, 'ACN', current_date - 1, -10.50, 'outro') returning * into v;
  r := r || case when v.empresa = 'DETECH' then 'ok ' else '<< FALHA ' end || 'a empresa vem da conta; ';
  r := r || case when v.criado_por_nome is distinct from 'outro' and v.criado_por_nome is not null then 'ok ' else '<< FALHA ' end || 'o autor vem do banco; ';
  begin insert into public.financeiro_saldos_informados (conta_id, empresa, dia, saldo) values (v_conta, 'ACN', current_date + 2, 1); r := r || '<< FALHA aceitou dia futuro; ';
  exception when sqlstate 'FS002' then r := r || 'ok recusa dia futuro; '; end;
  begin update public.financeiro_saldos_informados set saldo = 1 where conta_id = v_conta; r := r || '<< FALHA alterou; ';
  exception when insufficient_privilege then r := r || 'ok não altera; '; end;
  begin delete from public.financeiro_saldos_informados where conta_id = v_conta; r := r || '<< FALHA apagou; ';
  exception when insufficient_privilege then r := r || 'ok não apaga; '; end;

  if v_sem is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_sem, 'role', 'authenticated')::text, true);
    select count(*) into n from public.financeiro_saldos_informados;
    r := r || case when n = 0 then 'ok ' else '<< FALHA ' end || 'sem a aba não lê; ';
    begin insert into public.financeiro_saldos_informados (conta_id, empresa, dia, saldo) values (v_conta, 'ACN', current_date, 1); r := r || '<< FALHA sem a aba gravou; ';
    exception when insufficient_privilege or sqlstate 'FS001' then r := r || 'ok sem a aba não grava; '; end;
  end if;
  set local role anon;
  begin select count(*) into n from public.financeiro_saldos_informados; r := r || '<< FALHA a chave pública leu; ';
  exception when insufficient_privilege then r := r || 'ok chave pública não lê; '; end;
  reset role;
  raise exception 'TESTE (desfeito): %', r;
end $$;
