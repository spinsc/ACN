-- Ensaio da fatia L4 da locação (reajuste, fim do prazo e avisos), com a conta de teste; NADA fica gravado (termina em erro de propósito).
-- Rodar DEPOIS de locacao_l4.sql, ou antes de aplicar, com o conteúdo dele no lugar, dentro de begin; ... rollback;
-- Depois: select setval('public.locacao_contrato_seq', 1, false) where not exists (select 1 from public.locacao_contratos);
create or replace function pg_temp.tenta(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare r text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  begin
    set local role authenticated;
    execute p_sql into r;
    reset role;
    return coalesce(r, 'ok');
  exception when others then
    reset role;
    return 'ERRO ' || sqlstate;
  end;
end
$f$;
do $t$
declare
  r text := ''; falhas int := 0; n int := 0;
  z_auth uuid; z_id uuid; cli uuid; got text; a uuid; b uuid; c uuid;
begin
  select u.auth_id, u.id into z_auth, z_id from public.auth_usuarios u where u.email = 'zzteste@teste.acn.invalid';
  select x.id into cli from public.clientes x order by x.id limit 1;
  if z_auth is null or cli is null then raise exception 'ENSAIO: faltou a conta de teste ou um cliente'; end if;
  n := n + 1;
  if has_function_privilege('authenticated', 'public.locacao_reajuste_devido(uuid, date)', 'execute') or has_function_privilege('anon', 'public.locacao_reajuste_devido(uuid, date)', 'execute')
     or has_function_privilege('authenticated', 'public.calendario_eventos_locacao(date, date)', 'execute') or has_function_privilege('anon', 'public.calendario_eventos_locacao(date, date)', 'execute')
  then falhas := falhas + 1; r := r || E'\n direito de execução sobrando'; end if;
  update public.auth_usuarios set perfil = 'Compras', abas_permitidas = '["telecom"]'::jsonb, ver_valores = true where id = z_id;

  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','valor','100','dia_vencimento',10,'inicio','2026-01-15','cobrar_desde','2026-12-01','indice_reajuste','  IPCA  ')) ->> 'id'$q$, cli)); a := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','2026-01-15','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); b := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','DETECH','cliente_id','%s','preco_modo','fixo','valor','900','dia_vencimento',10,'inicio','2026-12-01','fim_previsto','2027-01-10','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); c := got::uuid;
  n := n + 1; if c is null or (select indice_reajuste from public.locacao_contratos where id = a) <> 'IPCA' then falhas := falhas + 1; r := r || E'\n 1 contratos: ' || got; end if;

  n := n + 1; if public.locacao_reajuste_devido(a, date '2026-12-14') is not null or public.locacao_reajuste_devido(a, date '2026-12-15') is distinct from date '2027-01-15' then falhas := falhas + 1; r := r || E'\n 2 um mes antes'; end if;
  n := n + 1; if public.locacao_reajuste_devido(a, date '2027-01-30') is distinct from date '2027-01-15' or public.locacao_reajuste_devido(a, date '2027-01-31') is not null then falhas := falhas + 1; r := r || E'\n 3 ate 15 dias depois'; end if;
  n := n + 1; if public.locacao_reajuste_devido(b, date '2027-01-01') is not null then falhas := falhas + 1; r := r || E'\n 4 sem preco nao avisa'; end if;
  got := pg_temp.tenta(z_auth, format($q$select (x ->> 'reajuste_em') || ' ' || (x ->> 'indice_reajuste') from jsonb_array_elements(public.locacao_ler() -> 'contratos') x where x ->> 'id' = '%s'$q$, a));
  n := n + 1; if got <> '2027-01-15 IPCA' then falhas := falhas + 1; r := r || E'\n 5 leitura: ' || got; end if;

  n := n + 1; select count(*)::text into got from public.calendario_alvos(date '2026-12-20') x where x.fonte = 'locacao_reajuste' and x.ref_id = a::text and x.dia = date '2027-01-15' and x.aba_destino = 'telecom'
     and x.texto_pronto like '%faz 1 ano(s) em 15/01/2027%' and x.texto_pronto like '%Índice combinado: IPCA.%' and x.texto_pronto not like '%R$%';
  if got::int < 1 or exists (select 1 from public.calendario_alvos(date '2026-12-20') x where x.fonte = 'locacao_reajuste' and x.usuario_id = z_id) then falhas := falhas + 1; r := r || E'\n 6 aviso de reajuste: ' || got; end if;
  n := n + 1; select string_agg(distinct x.fonte || ':' || split_part(x.ref_id, '#', 2), ',') into got from public.calendario_alvos(date '2026-12-10') x where x.ref_id like c::text || '%';
  if got is not null then falhas := falhas + 1; r := r || E'\n 7 antes dos 30 dias: ' || got; end if;
  n := n + 1; select string_agg(distinct split_part(x.ref_id, '#', 2) || ' ' || x.dias_atraso, ',') into got from public.calendario_alvos(date '2026-12-11') x where x.ref_id like c::text || '%';
  if got is distinct from '30 -30' then falhas := falhas + 1; r := r || E'\n 8 trinta dias antes: ' || coalesce(got, 'nada'); end if;
  n := n + 1; select string_agg(distinct split_part(x.ref_id, '#', 2) || ' ' || (x.texto_pronto like '%venceu em 10/01/2027%')::text, ',') into got from public.calendario_alvos(date '2027-01-11') x where x.ref_id like c::text || '%';
  if got is distinct from 'vencido true' then falhas := falhas + 1; r := r || E'\n 9 vencido: ' || coalesce(got, 'nada'); end if;
  n := n + 1; if exists (select 1 from public.calendario_alvos(date '2027-01-26') x where x.ref_id like c::text || '%') then falhas := falhas + 1; r := r || E'\n 10 depois de 15 dias para'; end if;

  n := n + 1; select string_agg(e.fonte || ' ' || to_char(e.dia, 'DD/MM') || ' ' || e.aba_destino || ' ' || ('zzteste@teste.acn.invalid' = any(e.emails))::text, ',' order by e.fonte, e.dia) into got
    from public.calendario_eventos_base(date '2027-01-01', date '2027-01-31') e where e.ref_id in (a::text, c::text);
  if got is distinct from 'locacao_fim 10/01 telecom true,locacao_reajuste 15/01 telecom true' then falhas := falhas + 1; r := r || E'\n 11 calendario: ' || coalesce(got, 'nada'); end if;

  -- informado o preço que começa no aniversário, o reajuste sai dos avisos
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','110','motivo','reajuste anual','vale_desde','2027-01-15'))::text$q$, a));
  n := n + 1; if public.locacao_reajuste_devido(a, date '2027-01-01') is not null or exists (select 1 from public.calendario_alvos(date '2027-01-01') x where x.fonte = 'locacao_reajuste' and x.ref_id = a::text)
    then falhas := falhas + 1; r := r || E'\n 12 reajuste informado continua avisando: ' || got; end if;
  -- editar troca o índice
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','editar','id','%s','atualizado_em',(select atualizado_em from public.locacao_contratos where id = '%s'),'empresa','ACN','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','2026-01-15','cobrar_desde','2026-12-01','indice_reajuste','IGP-M'))::text$q$, a, a, cli));
  n := n + 1; if (select indice_reajuste from public.locacao_contratos where id = a) <> 'IGP-M' then falhas := falhas + 1; r := r || E'\n 13 editar o indice: ' || got; end if;
  raise exception 'ENSAIO locacao L4 (tudo desfeito): % conferências, % falha(s)%', n, falhas, r;
end
$t$;
