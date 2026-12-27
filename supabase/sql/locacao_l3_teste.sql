-- Ensaio da fatia L3 da locação (a cobrança mensal), com a conta de teste; NADA fica gravado (termina em erro de propósito).
-- Rodar DEPOIS de locacao_l3.sql, ou antes de aplicar, com o conteúdo dele (sem o cron.schedule) no lugar, dentro de begin; ... rollback;
-- Depois: select setval('public.locacao_contrato_seq', 1, false) where not exists (select 1 from public.locacao_contratos);
--         select setval('public.financeiro_receber_seq', 1, false) where not exists (select 1 from public.financeiro_receber);
-- Os valores são os exemplos do plano (dezembro tem 31 dias), feitos à mão.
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
  z_auth uuid; z_id uuid; cli uuid; got text; rd uuid[]; v jsonb; k record; mA uuid;
  a uuid; b uuid; c uuid; d uuid; e uuid; f uuid; g uuid; h uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  dez date := date '2026-12-01';
begin
  select u.auth_id, u.id into z_auth, z_id from public.auth_usuarios u where u.email = 'zzteste@teste.acn.invalid';
  select x.id into cli from public.clientes x order by x.id limit 1;
  if z_auth is null or cli is null then raise exception 'ENSAIO: faltou a conta de teste ou um cliente'; end if;
  n := n + 1;
  if has_function_privilege('anon', 'public.locacao_financeiro_ler()', 'execute') or has_function_privilege('anon', 'public.locacao_cobranca_conferir(jsonb)', 'execute')
     or has_function_privilege('authenticated', 'public.locacao_cobrar(date)', 'execute') or has_function_privilege('authenticated', 'public.locacao_calcular(uuid, date)', 'execute')
     or has_function_privilege('authenticated', 'public.locacao_vencimento(date, integer)', 'execute') or has_function_privilege('authenticated', 'public.locacao_rever_cobrancas()', 'execute') or has_function_privilege('authenticated', 'public.locacao_rever_contrato()', 'execute')
  then falhas := falhas + 1; r := r || E'\n direito de execução sobrando'; end if;
  update public.auth_usuarios set perfil = 'Compras', abas_permitidas = '["telecom","financeiro"]'::jsonb, ver_valores = true where id = z_id;
  perform pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar(jsonb_build_object('acao','criar','modelo','Radio ZZ','series',(select jsonb_agg('ZC-' || i) from generate_series(1, 22) i)))::text$q$);
  select array_agg(x.id order by substring(x.serie from 4)::int) into rd from public.locacao_radios x where x.serie like 'ZC-%';
  n := n + 1; if array_length(rd, 1) <> 22 then raise exception 'ENSAIO: não criou os rádios'; end if;

  -- contratos: A a E por rádio a 100; F e G valor fechado 900; H sem preço
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','valor','100','dia_vencimento',10,'inicio','2026-12-01','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); a := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','DETECH','cliente_id','%s','preco_modo','por_radio','valor','100','dia_vencimento',31,'inicio','2026-12-01','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); b := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','valor','100','dia_vencimento',10,'inicio','2026-12-01','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); c := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','valor','100','dia_vencimento',10,'inicio','2026-12-01','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); d := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','valor','100','dia_vencimento',10,'inicio','2026-12-01','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); e := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','fixo','valor','900','dia_vencimento',10,'inicio','2026-12-11','cobrar_desde','2026-12-01')) ->> 'id'$q$, cli)); f := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','fixo','valor','900','dia_vencimento',10,'inicio','2026-11-01','fim_previsto','2026-11-30','cobrar_desde','2026-11-01')) ->> 'id'$q$, cli)); g := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','2026-11-01','cobrar_desde','2026-11-01')) ->> 'id'$q$, cli)); h := got::uuid;
  n := n + 1; if h is null then falhas := falhas + 1; r := r || E'\n 0 contratos: ' || got; end if;

  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',to_jsonb(('%s')::uuid[]),'dia','2026-12-01'))::text$q$, a, rd[1:10]::text));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','2026-12-16'))::text$q$, b, rd[11]));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',to_jsonb(('%s')::uuid[]),'dia','2026-12-16'))::text$q$, c, rd[12:14]::text));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','2026-12-01'))::text$q$, d, rd[15]));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','troca','contrato_id','%s','movimento_id',(select id from public.locacao_movimentos where radio_id = '%s'),'dia','2026-12-15','substituto_id','%s','defeito','nao liga'))::text$q$, d, rd[15], rd[16]));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','2026-12-01'))::text$q$, e, rd[17]));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',jsonb_build_array((select id from public.locacao_movimentos where radio_id = '%s')),'dia','2026-12-20'))::text$q$, e, rd[17]));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','2026-11-01'))::text$q$, h, rd[19]));

  n := n + 1; got := public.locacao_calcular(a, dez) ->> 'valor'; if got::numeric <> 1000.00 then falhas := falhas + 1; r := r || E'\n 1 dez radios o mes: ' || got; end if;
  n := n + 1; got := public.locacao_calcular(b, dez) ->> 'valor'; if got::numeric <> 51.61 then falhas := falhas + 1; r := r || E'\n 2 saiu dia 16: ' || got; end if;
  n := n + 1; got := public.locacao_calcular(c, dez) ->> 'valor'; if got::numeric <> 154.84 then falhas := falhas + 1; r := r || E'\n 3 tres saíram dia 16: ' || got; end if;
  n := n + 1; got := public.locacao_calcular(d, dez) ->> 'valor'; if got::numeric <> 100.00 then falhas := falhas + 1; r := r || E'\n 4 troca dia 15: ' || got; end if;
  n := n + 1; got := public.locacao_calcular(e, dez) ->> 'valor'; if got::numeric <> 61.29 then falhas := falhas + 1; r := r || E'\n 5 voltou dia 20: ' || got; end if;
  n := n + 1; got := public.locacao_calcular(f, dez) ->> 'valor'; if got::numeric <> 609.68 then falhas := falhas + 1; r := r || E'\n 6 fechado desde dia 11: ' || got; end if;
  n := n + 1; v := public.locacao_calcular(g, dez); if (v ->> 'valor')::numeric <> 0 or v ->> 'motivo' <> 'nada' then falhas := falhas + 1; r := r || E'\n 7 fechado vencido sem radio: ' || v::text; end if;
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','2026-11-01'))::text$q$, g, rd[18]));
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',jsonb_build_array((select id from public.locacao_movimentos where radio_id = '%s')),'dia','2026-12-10'))::text$q$, g, rd[18]));
  n := n + 1; got := public.locacao_calcular(g, dez) ->> 'valor'; if got::numeric <> 261.29 then falhas := falhas + 1; r := r || E'\n 8 vencido com radio ate dia 10: ' || got; end if;
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','encerrar','id','%s','dia','2026-12-21'))::text$q$, f));
  n := n + 1; got := public.locacao_calcular(f, dez) ->> 'valor'; if got::numeric <> 290.32 then falhas := falhas + 1; r := r || E'\n 9 encerrado dia 21: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','200','motivo','reajuste de teste','vale_desde','2026-11-30'))::text$q$, b));
  n := n + 1; if got <> 'ERRO LR064' then falhas := falhas + 1; r := r || E'\n 10 preco antes do inicio: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','200','motivo','reajuste de teste','vale_desde','2026-12-21'))::text$q$, b));
  n := n + 1; v := public.locacao_calcular(b, dez); if got not like '{%' or (v ->> 'valor')::numeric <> 87.10 or jsonb_array_length(v -> 'precos') <> 2 then falhas := falhas + 1; r := r || E'\n 11 preco novo no meio: ' || got || ' ' || (v ->> 'valor'); end if;
  n := n + 1; got := public.locacao_calcular(h, date '2026-11-01') ->> 'motivo'; if got <> 'sem_preco' then falhas := falhas + 1; r := r || E'\n 12 sem preco: ' || coalesce(got, 'nulo'); end if;

  got := pg_temp.tenta(z_auth, $q$select (x -> 'sem_preco') ->> 0 from jsonb_array_elements(public.locacao_financeiro_ler() -> 'pendencias') x where x ->> 'contrato' like 'LC-%' and jsonb_array_length(x -> 'sem_preco') > 0 limit 1$q$);
  n := n + 1; if got <> '11/2026' then falhas := falhas + 1; r := r || E'\n 13 pendencia sem preco: ' || got; end if;

  -- a rotina do dia 1 de janeiro
  v := public.locacao_cobrar(date '2027-01-01');
  n := n + 1; if (v ->> 'geradas')::int <> 8 or jsonb_array_length(v -> 'erros') <> 0 then falhas := falhas + 1; r := r || E'\n 14 rotina: ' || v::text; end if;
  n := n + 1;
  if (select string_agg(x.competencia::text || ':' || x.valor, ',' order by x.competencia) from public.locacao_cobrancas x where x.contrato_id = g) <> '2026-11-01:900.00,2026-12-01:261.29'
     or (select x.valor from public.locacao_cobrancas x where x.contrato_id = a) <> 1000.00 then falhas := falhas + 1; r := r || E'\n 15 cobrancas'; end if;
  select rr.* into k from public.locacao_cobrancas x join public.financeiro_receber rr on rr.id = x.receber_id where x.contrato_id = b;
  n := n + 1; if k.empresa <> 'DETECH' or k.origem <> 'locacao' or k.emissao_dia <> date '2027-01-01' or k.vencimento <> date '2027-01-31' or k.valor <> 87.10 or k.ajustado_em is null or k.descricao not like 'Locação de rádios LC-% · 12/2026'
    then falhas := falhas + 1; r := r || E'\n 16 conta a receber: ' || coalesce(k.empresa, '?') || ' ' || k.vencimento || ' ' || k.valor; end if;
  n := n + 1; if (public.locacao_cobrar(date '2027-01-01') ->> 'geradas')::int <> 0 then falhas := falhas + 1; r := r || E'\n 17 repetiu o mes'; end if;
  -- preco informado depois: o mes que faltou vem na proxima rotina
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','50'))::text$q$, h));
  v := public.locacao_cobrar(date '2027-01-05');
  n := n + 1; if (v ->> 'geradas')::int <> 2 then falhas := falhas + 1; r := r || E'\n 18 mes sem preco depois: ' || v::text; end if;
  n := n + 1; if (select string_agg(x.valor::text, ',' order by x.competencia) from public.locacao_cobrancas x where x.contrato_id = h) <> '50.00,50.00' then falhas := falhas + 1; r := r || E'\n 19 valores do h'; end if;
  n := n + 1; if (select rr.vencimento from public.locacao_cobrancas x join public.financeiro_receber rr on rr.id = x.receber_id where x.contrato_id = h limit 1) <> date '2027-01-10' then falhas := falhas + 1; r := r || E'\n 20 vencimento'; end if;

  -- conferir: uma volta registrada depois, em data do mes cobrado
  select m.id into mA from public.locacao_movimentos m where m.radio_id = rd[1];
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',jsonb_build_array('%s'),'dia','2026-12-15'))::text$q$, a, mA));
  select * into k from public.locacao_cobrancas x where x.contrato_id = a;
  n := n + 1; if k.valor_de_hoje <> 945.16 or k.valor <> 1000.00 then falhas := falhas + 1; r := r || E'\n 21 valor de hoje: ' || k.valor_de_hoje; end if;
  got := pg_temp.tenta(z_auth, format($q$select (x ->> 'conferir') from jsonb_array_elements(public.locacao_financeiro_ler() -> 'cobrancas') x where x ->> 'id' = '%s'$q$, k.id));
  n := n + 1; if got <> 'true' then falhas := falhas + 1; r := r || E'\n 22 nao marcou conferir: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_cobranca_conferir(jsonb_build_object('cobranca_id','%s','valor_de_hoje',1000))::text$q$, k.id));
  n := n + 1; if got <> 'ERRO LR004' then falhas := falhas + 1; r := r || E'\n 23 conferir valor velho: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_cobranca_conferir(jsonb_build_object('cobranca_id','%s','valor_de_hoje',945.16))::text$q$, k.id));
  got := pg_temp.tenta(z_auth, format($q$select (x ->> 'conferir') from jsonb_array_elements(public.locacao_financeiro_ler() -> 'cobrancas') x where x ->> 'id' = '%s'$q$, k.id));
  n := n + 1; if got <> 'false' then falhas := falhas + 1; r := r || E'\n 24 conferido: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.financeiro_receber_gravar(jsonb_build_object('acao','valor','id','%s','valor','945.16','motivo','volta registrada depois','atualizado_em',(select atualizado_em from public.financeiro_receber where id = '%s')))::text$q$, k.receber_id, k.receber_id));
  n := n + 1; if (select valor from public.financeiro_receber where id = k.receber_id) <> 945.16 then falhas := falhas + 1; r := r || E'\n 25 corrigir o valor nas contas a receber: ' || got; end if;

  perform pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',to_jsonb(('%s')::uuid[]),'dia','2026-12-20'))::text$q$, a, rd[20:21]::text));
  n := n + 1; select x.valor_de_hoje::text into got from public.locacao_cobrancas x where x.contrato_id = a; if got <> '1022.58' then falhas := falhas + 1; r := r || E'\n 30 saida em lote marca de novo: ' || got; end if;

  -- preço futuro: a leitura mostra o de hoje e o próximo
  perform pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','300','motivo','reajuste futuro','vale_desde','%s'))::text$q$, a, hoje + 40));
  got := pg_temp.tenta(z_auth, format($q$select (x ->> 'valor') || '/' || (x -> 'proximo_preco' ->> 'valor') from jsonb_array_elements(public.locacao_ler() -> 'contratos') x where x ->> 'id' = '%s'$q$, a));
  n := n + 1; if got <> '100.00/300.00' then falhas := falhas + 1; r := r || E'\n 26 preco de hoje e proximo: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select jsonb_array_length(public.locacao_ler('%s') -> 'detalhe' -> 'cobrancas') || ' ' || ((public.locacao_ler('%s') -> 'detalhe' -> 'cobrancas' -> 0) ->> 'numero' like 'TR-%%')$q$, g, g));
  n := n + 1; if got <> '2 true' then falhas := falhas + 1; r := r || E'\n 27 cobrancas no contrato: ' || got; end if;

  update public.auth_usuarios set abas_permitidas = '["telecom"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, 'select public.locacao_financeiro_ler()::text');
  n := n + 1; if got <> 'ERRO LR001' then falhas := falhas + 1; r := r || E'\n 28 telecom le as cobrancas do financeiro: ' || left(got, 60); end if;
  update public.auth_usuarios set abas_permitidas = '["telecom","financeiro"]'::jsonb, ver_valores = false where id = z_id;
  got := pg_temp.tenta(z_auth, 'select count(*) from public.locacao_cobrancas');
  n := n + 1; if got <> '0' then falhas := falhas + 1; r := r || E'\n 29 sem valores le a tabela: ' || got; end if;
  raise exception 'ENSAIO locacao L3 (tudo desfeito): % conferências, % falha(s)%', n, falhas, r;
end
$t$;
