-- Desfaz financeiro_fechamento_do_mes.sql (os fechamentos gravados ficam; só as travas saem).
drop trigger if exists centro_custo_fechamentos_quem on public.centro_custo_fechamentos;
drop trigger if exists financeiro_titulos_fechamento on public.financeiro_titulos;
drop trigger if exists financeiro_receber_fechamento on public.financeiro_receber;
drop trigger if exists financeiro_receber_baixas_fechamento on public.financeiro_receber_baixas;
drop function if exists public.centro_custo_fechamentos_quem();
drop function if exists public.financeiro_titulos_fechamento();
drop function if exists public.financeiro_receber_fechamento();
drop function if exists public.financeiro_receber_baixas_fechamento();

-- tira do "a receber" a data em que a conta nasceu
do $remendo$
declare v_def text := pg_get_functiondef('public.financeiro_receber_ler(uuid[])'::regprocedure);
begin
  execute replace(v_def, $a$ 'criado_em', t.criado_em,$a$, '');
end $remendo$;
