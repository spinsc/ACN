-- Apaga 14 cópias de segurança com mais de 30 dias (PLANO_BLINDAGEM_AMBIENTE.md, seção 7.2), autorizado pelo usuário em 15/12/2026 ("Sim, apagar").
-- São cópias do "antes" de correções antigas (30/10 a 12/11/2026): unificação de nomes de 11/11, estruturas da XRE, OP e logs apagados, chicotes, reservas,
-- telefones, abas do calendário e regras 114. NÃO há reversão: o dado só existia nelas. Conferido ao vivo antes de apagar: 5.613 linhas no total, nenhuma citada
-- por função, visão, rotina agendada, gatilho, política, chave estrangeira nem script de reversão.
-- O script aborta (nada é apagado) se alguma tabela tiver número de linhas diferente do inventário (alguém escreveu nela) ou se algo passar a depender dela.
-- `drop table` sem CASCADE de propósito: se houver dependência escondida, o banco recusa.
do $mig$
declare
  alvo constant jsonb := '{
    "unificacao_nomes_20261111_antes": 5315, "unificacao_nomes_20261111_contagem": 80,
    "oples_xre_antes_20261105": 6, "oples_xre_antes_20261106": 6, "op_configuracao_respostas_xre_antes_20261105": 54,
    "veiculo_item_materiais_xre_antes_20261106": 5, "veiculo_regra_materiais_xre_antes_20261106": 1,
    "logs_movimentacao_opl_apagados_20261030": 6, "oples_apagadas_20261030": 1,
    "chicotes_demandas_backup_20261103": 13, "estoque_reservas_backup_20261103": 4,
    "telefones_antes_formatacao_20261104": 99, "abas_antes_calendario_20261112": 11, "regras_114_antes_20261112": 12
  }';
  t text; esperado bigint; n bigint; oid_t oid; usos bigint; apagadas int := 0; linhas bigint := 0;
begin
  set local lock_timeout = '3s';

  for t, esperado in select key, value::bigint from jsonb_each_text(alvo) loop
    oid_t := to_regclass('public.' || quote_ident(t));
    if oid_t is null then raise exception 'Abortado: public.% não existe mais.', t; end if;
    execute format('select count(*) from public.%I', t) into n;
    if n <> esperado then raise exception 'Abortado: public.% tem % linha(s), o inventário dizia %. Alguém mexeu nela.', t, n, esperado; end if;
    select count(*) into usos from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosrc like '%' || t || '%';
    if usos > 0 then raise exception 'Abortado: % função(ões) citam public.%.', usos, t; end if;
    select count(*) into usos from cron.job j where j.command like '%' || t || '%';
    if usos > 0 then raise exception 'Abortado: uma rotina agendada cita public.%.', t; end if;
    linhas := linhas + n;
  end loop;

  for t in select key from jsonb_each_text(alvo) loop
    execute format('drop table public.%I', t);
    apagadas := apagadas + 1;
  end loop;

  raise notice 'apagadas % tabelas, % linhas', apagadas, linhas;
end
$mig$;
