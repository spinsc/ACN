-- Remove a tabela kiting_checklist (VAZIA, sem uso): a última das 8 antigas sem política do PLANO_BLINDAGEM_AMBIENTE.md, seção 7. NÃO APLICADA: guardada para rodar FORA DO HORÁRIO.
-- Por que fica à parte das outras seis (tabelas_antigas_vazias_20261215.sql): ela tem uma chave estrangeira para `oples` (kiting_checklist_opl_id_fkey, ON DELETE CASCADE) e
-- apagar a tabela tira os gatilhos de integridade que moram em `oples`, o que pede um bloqueio EXCLUSIVO curto na tabela mais usada do sistema. Com o lock_timeout de 3 s a
-- migração desiste sem efeito se `oples` estiver ocupada, mas até lá as consultas novas esperam na fila: por isso, fora do horário de uso (e, se desistir, repetir).
-- Reversão: tabela_kiting_checklist_vazia_20261215_reverter.sql.
-- Faz o mesmo que o script das outras seis: aborta se houver linha; tira a tabela da lista do renomear_opl (um `execute` em tabela que não existe derrubaria o renomear de
-- toda OP); apaga as 2 linhas do registro pessoa_colunas; apaga a tabela e a função de gatilho dela.
do $mig$
declare
  t text; d text; n bigint; apagadas int;
begin
  set local lock_timeout = '3s';

  select count(*) into n from public.kiting_checklist;
  if n > 0 then raise exception 'Abortado: public.kiting_checklist tem % linha(s). Só se removem tabelas vazias.', n; end if;

  d := pg_get_functiondef('public.renomear_opl(uuid,text,text,boolean)'::regprocedure);
  t := $q$'kiting_checklist.opl', $q$;
  if (length(d) - length(replace(d, t, ''))) <> length(t) then raise exception 'renomear_opl: o trecho % não aparece exatamente uma vez', t; end if;
  execute replace(d, t, '');

  delete from public.pessoa_colunas where tabela = 'kiting_checklist';
  get diagnostics apagadas = row_count;
  raise notice 'pessoa_colunas: % linha(s) de registro apagada(s)', apagadas;

  drop table public.kiting_checklist;                       -- sem CASCADE: se algo ainda depender dela, a migração inteira falha
  drop function if exists public.pessoa_trg_kiting_checklist();
end
$mig$;
