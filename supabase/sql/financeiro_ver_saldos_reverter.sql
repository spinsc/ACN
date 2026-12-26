-- Desfaz o financeiro_ver_saldos.sql. A coluna auth_usuarios.ver_saldos FICA (guarda quem foi marcado; apagar coluna só com pedido).
alter policy etapa17_abas on public.conciliacao_extratos
  using ((select public.tem_alguma_aba(array['financeiro']))) with check ((select public.tem_alguma_aba(array['financeiro'])));
alter policy etapa17_abas on public.conciliacao_lancamentos
  using ((select public.tem_alguma_aba(array['financeiro']))) with check ((select public.tem_alguma_aba(array['financeiro'])));
alter policy etapa17_valores on public.financeiro_fluxo_saldos
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
alter policy financeiro_saldos_informados_le on public.financeiro_saldos_informados
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
alter policy financeiro_saldos_informados_grava on public.financeiro_saldos_informados
  with check ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));

do $p$
declare
  d text; alvo text;
begin
  d := pg_get_functiondef('public.financeiro_fluxo_ler()'::regprocedure);
  d := replace(d, $a$'contas', v_contas, 'ver_saldos', (select public.pode_ver_saldos()), 'saldos', case when (select public.pode_ver_saldos()) then v_saldos else '[]'::jsonb end, 'extratos', case when (select public.pode_ver_saldos()) then v_extratos else '[]'::jsonb end,$a$, $n$'contas', v_contas, 'saldos', v_saldos, 'extratos', v_extratos,$n$);
  d := replace(d, $a$'movimentos', case when (select public.pode_ver_saldos()) then v_mov else '[]'::jsonb end,$a$, $n$'movimentos', v_mov,$n$);
  execute d;
  d := pg_get_functiondef('public.financeiro_fluxo_gravar(jsonb)'::regprocedure);
  alvo := $a$
    if not (select public.pode_ver_saldos()) then raise exception 'Sem permissão: informar saldo é de quem tem "Ver saldos e extratos".' using errcode = 'FL003'; end if;$a$;
  d := replace(d, alvo, '');
  execute d;
  d := pg_get_functiondef('public.auth_usuarios_registrar_permissoes()'::regprocedure);
  d := replace(d, $a$
      ('ver_saldos', old.ver_saldos::text, new.ver_saldos::text),$a$, '');
  execute d;
end
$p$;

drop function if exists public.pode_ver_saldos();
