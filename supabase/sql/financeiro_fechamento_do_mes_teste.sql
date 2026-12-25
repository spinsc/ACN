-- Teste do fechamento do mês no financeiro. TUDO É DESFEITO: o relatório vem na mensagem de erro que começa com "ENSAIO".
-- Antes de aplicar: rode com o texto de financeiro_fechamento_do_mes.sql colado entre o `begin;` e o `do`. Depois de aplicado: rode como está.
-- Usa duas contas de novembro e uma de dezembro que já existem (mudadas só dentro do ensaio) e contas a receber inventadas.
begin;
set local lock_timeout = '3s';
-- >>> MIGRAÇÃO EM ENSAIO <<<
do $$
declare
  r text := '';
  v_admin uuid := (select auth_id from public.auth_usuarios where perfil = 'Admin' and ativo and auth_id is not null order by nome limit 1);
  v_comum uuid := (select auth_id from public.auth_usuarios where perfil <> 'Admin' and perfil not ilike 'gerente%' and ativo and auth_id is not null order by nome limit 1);
  v_gerente uuid := (select auth_id from public.auth_usuarios where perfil ilike 'gerente%' and ativo and auth_id is not null order by nome limit 1);
  a public.financeiro_titulos; b public.financeiro_titulos; c public.financeiro_titulos;
  v_conta uuid; v_rec uuid; v_baixa uuid;
begin
  select * into a from public.financeiro_titulos where situacao = 'aberto' and origem like 'nota%' and emissao_dia between '2026-11-01' and '2026-11-30' and programado_para is null order by numero limit 1;
  select * into b from public.financeiro_titulos where situacao = 'aberto' and origem like 'nota%' and emissao_dia between '2026-11-01' and '2026-11-30' and programado_para is null and id <> a.id order by numero limit 1;
  select * into c from public.financeiro_titulos where situacao = 'aberto' and origem like 'nota%' and emissao_dia >= '2026-12-01' and programado_para is null order by numero limit 1;
  select id into v_conta from public.contas_bancarias where empresa = a.empresa and ativo limit 1;
  if a.id is null or b.id is null or v_conta is null then raise exception 'ENSAIO: faltam contas de novembro ou a conta bancária'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  -- antes de fechar: b é paga com data de novembro
  update public.financeiro_titulos set situacao = 'pago', pago_em = '2026-11-28', pago_conta_id = v_conta, valor_pago = valor, comprovante = 'privado:contas-a-pagar/ensaio', comprovante_nome = 'ensaio', baixa_em = now() where id = b.id;

  begin perform set_config('request.jwt.claims', json_build_object('sub', v_comum, 'role', 'authenticated')::text, true);
    insert into public.centro_custo_fechamentos (ano, mes, fechado_por_nome) values (2026, 11, 'ensaio'); r := r || E'\nFALHA 1 quem não é gerente fechou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM010' then 'OK 1 só Admin e gerente fecham' else 'FALHA 1 ' || sqlstate || ' ' || sqlerrm end; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_gerente, 'role', 'authenticated')::text, true);
  begin insert into public.centro_custo_fechamentos (ano, mes, fechado_por_nome) values (2026, 11, 'ensaio'); r := r || E'\nOK 2 o gerente fecha';
  exception when others then r := r || E'\nFALHA 2 ' || sqlstate || ' ' || sqlerrm; end;

  begin update public.financeiro_titulos set situacao = 'pago', pago_em = '2026-11-30', pago_conta_id = v_conta, valor_pago = valor, comprovante = 'privado:contas-a-pagar/ensaio', comprovante_nome = 'x', baixa_em = now() where id = a.id; r := r || E'\nFALHA 3 baixa em mês fechado passou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM001' then 'OK 3 baixa com data no mês fechado barrada' else 'FALHA 3 ' || sqlstate || ' ' || sqlerrm end; end;
  begin update public.financeiro_titulos set situacao = 'pago', pago_em = '2026-12-10', pago_conta_id = v_conta, valor_pago = valor, comprovante = 'privado:contas-a-pagar/ensaio', comprovante_nome = 'x', baixa_em = now() where id = a.id;
    update public.financeiro_titulos set situacao = 'aberto', pago_em = null, pago_conta_id = null, valor_pago = null, comprovante = null, comprovante_nome = null, baixa_em = null where id = a.id;
    r := r || E'\nOK 4 pagar e estornar hoje uma conta antiga continua valendo';
  exception when others then r := r || E'\nFALHA 4 ' || sqlstate || ' ' || sqlerrm; end;
  begin update public.financeiro_titulos set situacao = 'aberto', pago_em = null, pago_conta_id = null, valor_pago = null, comprovante = null, comprovante_nome = null, baixa_em = null where id = b.id; r := r || E'\nFALHA 5 estorno de novembro passou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM002' then 'OK 5 estorno de pagamento do mês fechado barrado' else 'FALHA 5 ' || sqlstate || ' ' || sqlerrm end; end;
  begin update public.financeiro_titulos set situacao = 'cancelado', cancelado_em = now(), cancelado_origem = 'pessoa', cancelado_motivo = 'ensaio' where id = a.id; r := r || E'\nFALHA 6 cancelamento passou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM003' then 'OK 6 pessoa não cancela conta do mês fechado' else 'FALHA 6 ' || sqlstate || ' ' || sqlerrm end; end;
  begin update public.financeiro_titulos set situacao = 'cancelado', cancelado_em = now(), cancelado_origem = 'nota', cancelado_motivo = 'ensaio' where id = a.id;
    update public.financeiro_titulos set situacao = 'aberto', cancelado_em = null, cancelado_origem = null, cancelado_motivo = null where id = a.id;
    r := r || E'\nOK 7 o sistema cancela e reabre pela nota';
  exception when others then r := r || E'\nFALHA 7 ' || sqlstate || ' ' || sqlerrm; end;
  begin update public.financeiro_titulos set vencimento = vencimento + 5, ajustado_em = clock_timestamp() where id = a.id; r := r || E'\nFALHA 8 mudança de vencimento por pessoa passou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM003' then 'OK 8 pessoa não muda o vencimento' else 'FALHA 8 ' || sqlstate || ' ' || sqlerrm end; end;
  begin update public.financeiro_titulos set atualizado_em = now(), programado_para = '2026-12-30', programado_conta_id = v_conta, programado_em = now() where id = a.id; r := r || E'\nOK 9 programar a conta antiga continua valendo';
  exception when others then r := r || E'\nFALHA 9 ' || sqlstate || ' ' || sqlerrm; end;
  if c.id is not null then
    begin update public.financeiro_titulos set situacao = 'cancelado', cancelado_em = now(), cancelado_origem = 'pessoa', cancelado_motivo = 'ensaio' where id = c.id; r := r || E'\nOK 10 conta de dezembro muda';
    exception when others then r := r || E'\nFALHA 10 ' || sqlstate || ' ' || sqlerrm; end;
  else r := r || E'\n-- 10 sem conta de dezembro para testar';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin insert into public.financeiro_receber (empresa, origem, cliente_nome, emissao_dia, vencimento, valor, historico) values (a.empresa, 'manual', 'ENSAIO', '2026-11-15', '2026-12-15', 10, '[]'); r := r || E'\nFALHA 11 lançou conta a receber no mês fechado';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM004' then 'OK 11 não se lança a receber no mês fechado' else 'FALHA 11 ' || sqlstate || ' ' || sqlerrm end; end;
  begin insert into public.financeiro_receber (empresa, origem, chave, cliente_nome, emissao_dia, vencimento, valor, historico) values (a.empresa, 'nota_parcela', 'ENSAIO-CHAVE', 'ENSAIO', '2026-11-15', '2026-12-15', 10, '[]') returning id into v_rec; r := r || E'\nOK 12 a conta que nasce do XML atrasado entra';
  exception when others then r := r || E'\nFALHA 12 ' || sqlstate || ' ' || sqlerrm; end;
  begin insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido) values (v_rec, '2026-11-20', v_conta, 5); r := r || E'\nFALHA 13 recebimento em mês fechado passou';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM005' then 'OK 13 recebimento com data no mês fechado barrado' else 'FALHA 13 ' || sqlstate || ' ' || sqlerrm end; end;
  begin insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido) values (v_rec, '2026-12-20', v_conta, 5) returning id into v_baixa;
    update public.financeiro_receber_baixas set estornada_em = now(), estorno_motivo = 'ensaio' where id = v_baixa; r := r || E'\nOK 14 receber e estornar em dezembro vale';
  exception when others then r := r || E'\nFALHA 14 ' || sqlstate || ' ' || sqlerrm; end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_gerente, 'role', 'authenticated')::text, true);
  begin update public.centro_custo_fechamentos set reaberto_em = now(), motivo_reabertura = 'ensaio' where ano = 2026 and mes = 11; r := r || E'\nFALHA 15 o gerente reabriu';
  exception when others then r := r || E'\n' || case when sqlstate = 'FM012' then 'OK 15 só o Admin reabre' else 'FALHA 15 ' || sqlstate || ' ' || sqlerrm end; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin update public.centro_custo_fechamentos set reaberto_em = now(), motivo_reabertura = 'ensaio' where ano = 2026 and mes = 11;
    update public.financeiro_titulos set situacao = 'cancelado', cancelado_em = now(), cancelado_origem = 'pessoa', cancelado_motivo = 'ensaio' where id = a.id;
    r := r || E'\nOK 16 reaberto, a conta volta a mudar';
  exception when others then r := r || E'\nFALHA 16 ' || sqlstate || ' ' || sqlerrm; end;

  raise exception 'ENSAIO (tudo desfeito):%', r;
end $$;
rollback;
