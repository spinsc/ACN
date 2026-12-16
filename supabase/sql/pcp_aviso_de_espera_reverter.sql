-- Desfaz pcp_aviso_de_espera.sql (PCP 1.5): tira o ramo e a aba do Calendário integrado e apaga a função. Os avisos que já existem se resolvem sozinhos na próxima rodada.
do $do$
declare corpo text;
begin
  select pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure) into corpo;
  corpo := replace(corpo, E'\n  union all\n  select * from public.calendario_eventos_pcp(p_inicio, p_fim)', '');
  execute corpo;
  select pg_get_functiondef('public.calendario_alvos(date)'::regprocedure) into corpo;
  corpo := replace(corpo, ' when ''pcp_espera'' then ''pcp''', '');
  execute corpo;
end
$do$;
drop function if exists public.calendario_eventos_pcp(date, date);
