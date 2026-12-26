-- "Ver saldos e extratos" pessoa a pessoa (decisão do Matheus de 03/12/2026, construída em 26/12/2026).
-- Ter a aba Financeiro deixa de bastar para ver o extrato e o saldo dos bancos: precisa ser Admin ou ter a marca em Admin > Usuários.
-- Cobre: conciliação bancária (extratos e lançamentos), saldos do Fluxo de caixa e o que a leitura do fluxo devolve. O nome das contas bancárias (sem saldo)
-- continua visível a quem programa e dá baixa. Começa só com os Admin (decisão do Matheus): a coluna nasce falsa para todos.
-- As funções do fluxo são alteradas por remendo do texto que está no banco (âncora conferida uma única vez), nunca recriadas do zero.

alter table public.auth_usuarios add column if not exists ver_saldos boolean not null default false;

create or replace function public.pode_ver_saldos()
 returns boolean
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  select coalesce((select u.perfil = 'Admin' or coalesce(u.ver_saldos, false)
                     from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false) limit 1), false);
$function$;
revoke all on function public.pode_ver_saldos() from public, anon;
grant execute on function public.pode_ver_saldos() to authenticated;

alter policy etapa17_abas on public.conciliacao_extratos
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_saldos()))
  with check ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_saldos()));
alter policy etapa17_abas on public.conciliacao_lancamentos
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_saldos()))
  with check ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_saldos()));
alter policy etapa17_valores on public.financeiro_fluxo_saldos
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()) and (select public.pode_ver_saldos()));
alter policy financeiro_saldos_informados_le on public.financeiro_saldos_informados
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()) and (select public.pode_ver_saldos()));
alter policy financeiro_saldos_informados_grava on public.financeiro_saldos_informados
  with check ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()) and (select public.pode_ver_saldos()));

do $p$
declare
  d text; alvo text; novo text;
begin
  -- 1) a leitura do fluxo não devolve saldo, extrato nem movimento de conta a quem não pode, e diz que não pode
  d := pg_get_functiondef('public.financeiro_fluxo_ler()'::regprocedure);
  alvo := $a$'contas', v_contas, 'saldos', v_saldos, 'extratos', v_extratos,$a$;
  if (length(d) - length(replace(d, alvo, ''))) / length(alvo) <> 1 then raise exception 'fluxo_ler: âncora 1 não está uma única vez'; end if;
  novo := $n$'contas', v_contas, 'ver_saldos', (select public.pode_ver_saldos()), 'saldos', case when (select public.pode_ver_saldos()) then v_saldos else '[]'::jsonb end, 'extratos', case when (select public.pode_ver_saldos()) then v_extratos else '[]'::jsonb end,$n$;
  d := replace(d, alvo, novo);
  alvo := $a$'movimentos', v_mov,$a$;
  if (length(d) - length(replace(d, alvo, ''))) / length(alvo) <> 1 then raise exception 'fluxo_ler: âncora 2 não está uma única vez'; end if;
  novo := $n$'movimentos', case when (select public.pode_ver_saldos()) then v_mov else '[]'::jsonb end,$n$;
  d := replace(d, alvo, novo);
  execute d;

  -- 2) informar o saldo de uma conta pede a marca
  d := pg_get_functiondef('public.financeiro_fluxo_gravar(jsonb)'::regprocedure);
  alvo := $a$if v_acao = 'saldo' then$a$;
  if (length(d) - length(replace(d, alvo, ''))) / length(alvo) <> 1 then raise exception 'fluxo_gravar: âncora não está uma única vez'; end if;
  novo := $n$if v_acao = 'saldo' then
    if not (select public.pode_ver_saldos()) then raise exception 'Sem permissão: informar saldo é de quem tem "Ver saldos e extratos".' using errcode = 'FL003'; end if;$n$;
  d := replace(d, alvo, novo);
  execute d;

  -- 3) o histórico de permissões anota a marca
  d := pg_get_functiondef('public.auth_usuarios_registrar_permissoes()'::regprocedure);
  alvo := $a$('ver_valores', old.ver_valores::text, new.ver_valores::text),$a$;
  if (length(d) - length(replace(d, alvo, ''))) / length(alvo) <> 1 then raise exception 'historico de permissoes: âncora não está uma única vez'; end if;
  novo := $n$('ver_valores', old.ver_valores::text, new.ver_valores::text),
      ('ver_saldos', old.ver_saldos::text, new.ver_saldos::text),$n$;
  d := replace(d, alvo, novo);
  execute d;
end
$p$;
