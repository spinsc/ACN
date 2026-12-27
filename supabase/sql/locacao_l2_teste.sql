-- Ensaio da fatia L2 da locação (troca, conserto, perda), com a conta de teste; NADA fica gravado (termina em erro de propósito).
-- Rodar DEPOIS de locacao_l2.sql, ou antes de aplicar, com o conteúdo de locacao_l2.sql no lugar marcado, dentro de begin; ... rollback;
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
  z_auth uuid; z_id uuid; cli uuid; got text; v_c uuid; r1 uuid; r2 uuid; r3 uuid; r4 uuid; r5 uuid; m1 uuid; m2 uuid; m3 uuid;
  k1 uuid; k2 uuid; k3 uuid; os1 record;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ini date := (now() at time zone 'America/Sao_Paulo')::date - 40;
begin
  select u.auth_id, u.id into z_auth, z_id from public.auth_usuarios u where u.email = 'zzteste@teste.acn.invalid';
  select c.id into cli from public.clientes c order by c.id limit 1;
  if z_auth is null or cli is null then raise exception 'ENSAIO: faltou a conta de teste ou um cliente'; end if;
  n := n + 1;
  if has_function_privilege('anon', 'public.locacao_conserto_gravar(jsonb)', 'execute') or has_function_privilege('anon', 'public.locacao_radio_historico(uuid)', 'execute')
     or has_function_privilege('anon', 'public.locacao_movimento_gravar(jsonb)', 'execute') or has_function_privilege('anon', 'public.locacao_radio_gravar(jsonb)', 'execute')
     or has_function_privilege('authenticated', 'public.locacao_abrir_conserto(jsonb, uuid, uuid, uuid, text, text, date)', 'execute')
  then falhas := falhas + 1; r := r || E'\n direito de execução sobrando'; end if;
  update public.auth_usuarios set perfil = 'Compras', abas_permitidas = '["telecom"]'::jsonb, ver_valores = true where id = z_id;
  perform pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar('{"acao":"criar","series":["ZL-1","ZL-2","ZL-3","ZL-4","ZL-5"],"modelo":"Radio ZZ"}'::jsonb)::text$q$);
  select id into r1 from public.locacao_radios where serie_norm = 'ZL1'; select id into r2 from public.locacao_radios where serie_norm = 'ZL2';
  select id into r3 from public.locacao_radios where serie_norm = 'ZL3'; select id into r4 from public.locacao_radios where serie_norm = 'ZL4'; select id into r5 from public.locacao_radios where serie_norm = 'ZL5';
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','%s','cobrar_desde','%s')) ->> 'id'$q$, cli, ini, ini));
  v_c := got::uuid;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s','%s'),'dia','%s'))::text$q$, v_c, r1, r2, ini + 1));
  n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 0 saida: ' || got; end if;
  select id into m1 from public.locacao_movimentos where radio_id = r1; select id into m2 from public.locacao_movimentos where radio_id = r2;

  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','troca','contrato_id','%s','movimento_id','%s','dia','%s','substituto_id','%s','defeito',' '))::text$q$, v_c, m1, hoje - 5, r3));
  n := n + 1; if got <> 'ERRO LR070' then falhas := falhas + 1; r := r || E'\n 1 troca sem defeito: ' || got; end if;
  n := n + 1; if (select volta_dia from public.locacao_movimentos where id = m1) is not null or exists (select 1 from public.locacao_movimentos where radio_id = r3) then falhas := falhas + 1; r := r || E'\n 2 troca recusada deixou rastro'; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','troca','contrato_id','%s','movimento_id','%s','dia','%s','substituto_id','%s','defeito','nao liga'))::text$q$, v_c, m1, hoje - 5, r2));
  n := n + 1; if got <> 'ERRO LR060' then falhas := falhas + 1; r := r || E'\n 3 substituto que ja esta fora: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','troca','contrato_id','%s','movimento_id','%s','dia','%s','substituto_id','%s','defeito','nao liga')) -> 'os' ->> 0$q$, v_c, m1, hoje - 5, r3));
  n := n + 1; if got not like 'OS-%' then falhas := falhas + 1; r := r || E'\n 4 troca: ' || got; end if;
  select * into os1 from public.sac_ordens_servico where numero_os = got;
  n := n + 1; if os1.id is null or os1.status <> 'Aprovado' or os1.cobranca <> 'garantia' or os1.tipo_servico <> 'Conserto' or os1.empresa <> 'ACN' or os1.numero_serie <> 'ZL-1' or os1.defeito_reclamado <> 'nao liga' or os1.is_manutencao_veicular or os1.viagem_id is not null
    then falhas := falhas + 1; r := r || E'\n 5 OS errada: ' || coalesce(os1.status, 'nula'); end if;
  n := n + 1; if not exists (select 1 from public.demandas_setoriais d where d.sac_os_id = os1.id and d.setor_destino = 'Laboratorio' and d.sac_fase = 'execucao' and d.status = 'Pendente')
    then falhas := falhas + 1; r := r || E'\n 6 sem demanda do laboratorio'; end if;
  n := n + 1; if (select volta_dia from public.locacao_movimentos where id = m1) <> hoje - 5 or not exists (select 1 from public.locacao_movimentos where radio_id = r3 and saida_dia = hoje - 5 and volta_dia is null)
    then falhas := falhas + 1; r := r || E'\n 7 movimentos da troca'; end if;
  got := pg_temp.tenta(z_auth, format($q$select (x -> 'conserto' ->> 'os_status') from jsonb_array_elements(public.locacao_ler() -> 'radios') x where x ->> 'id' = '%s'$q$, r1));
  n := n + 1; if got <> 'Aprovado' then falhas := falhas + 1; r := r || E'\n 8 ler conserto: ' || got; end if;
  select id into k1 from public.locacao_consertos where radio_id = r1;

  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r1, hoje));
  n := n + 1; if got <> 'ERRO LR071' then falhas := falhas + 1; r := r || E'\n 9 sair no conserto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_gravar(jsonb_build_object('acao','tirar_de_uso','id','%s','motivo','velho demais'))::text$q$, r1));
  n := n + 1; if got <> 'ERRO LR071' then falhas := falhas + 1; r := r || E'\n 10 tirar de uso no conserto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','desfazer_volta','movimento_id','%s','motivo','engano de teste'))::text$q$, m1));
  n := n + 1; if got <> 'ERRO LR072' then falhas := falhas + 1; r := r || E'\n 11 desfazer volta com conserto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','cancelar','movimento_id','%s','motivo','engano de teste'))::text$q$, m1));
  n := n + 1; if got <> 'ERRO LR072' then falhas := falhas + 1; r := r || E'\n 12 cancelar saida com conserto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','voltou','conserto_id','%s','dia','%s'))::text$q$, k1, hoje));
  n := n + 1; if got <> 'ERRO LR076' then falhas := falhas + 1; r := r || E'\n 13 voltar com OS aberta: ' || got; end if;
  update public.sac_ordens_servico set status = 'Concluído' where id = os1.id;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','voltou','conserto_id','%s','dia','%s'))::text$q$, k1, hoje - 2));
  n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 14 voltou do conserto: ' || got; end if;
  n := n + 1; if (select status from public.sac_ordens_servico where id = os1.id) <> 'Entregue' or (select data_saida from public.sac_ordens_servico where id = os1.id) is null
    then falhas := falhas + 1; r := r || E'\n 15 OS nao foi a Entregue'; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r1, hoje - 3));
  n := n + 1; if got <> 'ERRO LR061' then falhas := falhas + 1; r := r || E'\n 16 sair antes de voltar do conserto: ' || got; end if;

  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',jsonb_build_array('%s'),'dia','%s','defeitos',jsonb_build_object('%s','antena quebrada'))) -> 'os' ->> 0$q$, v_c, m2, hoje - 4, m2));
  n := n + 1; if got not like 'OS-%' or got = os1.numero_os then falhas := falhas + 1; r := r || E'\n 17 volta com defeito: ' || got; end if;
  select id into k2 from public.locacao_consertos where radio_id = r2;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','cancelar','conserto_id','%s','motivo','nao tinha defeito'))::text$q$, k2));
  n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 18 cancelar envio: ' || got; end if;
  n := n + 1; if (select o.status from public.sac_ordens_servico o join public.locacao_consertos k on k.os_id = o.id where k.id = k2) <> 'Cancelada'
    or (select jsonb_array_length(d.logs_demanda) from public.demandas_setoriais d join public.locacao_consertos k on k.os_id = d.sac_os_id where k.id = k2) <> 2
    then falhas := falhas + 1; r := r || E'\n 19 OS nao cancelada ou sem recado'; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','desfazer_volta','movimento_id','%s','motivo','engano de teste'))::text$q$, m2));
  n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 20 desfazer volta depois de cancelar: ' || got; end if;

  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','enviar','radio_id','%s','dia','%s','defeito','chiado'))::text$q$, r4, hoje));
  n := n + 1; if got <> 'ERRO LR033' then falhas := falhas + 1; r := r || E'\n 21 enviar sem empresa: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','enviar','radio_id','%s','dia','%s','defeito','chiado','empresa','DETECH')) -> 'os' ->> 0$q$, r4, hoje));
  n := n + 1; if got not like 'OS-%' or (select empresa || '|' || cliente_nome from public.sac_ordens_servico where numero_os = got) <> 'DETECH|Locação de rádios (aparelho na prateleira)'
    then falhas := falhas + 1; r := r || E'\n 22 enviar da prateleira: ' || got; end if;
  select id into k3 from public.locacao_consertos where radio_id = r4;
  update public.sac_ordens_servico set status = 'Em Execução' where id = (select os_id from public.locacao_consertos where id = k3);
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','cancelar','conserto_id','%s','motivo','engano de teste'))::text$q$, k3));
  n := n + 1; if got <> 'ERRO LR077' then falhas := falhas + 1; r := r || E'\n 23 cancelar com laboratorio trabalhando: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','enviar','radio_id','%s','dia','%s','defeito','chiado','empresa','ACN'))::text$q$, r3, hoje));
  n := n + 1; if got <> 'ERRO LR060' then falhas := falhas + 1; r := r || E'\n 24 enviar radio com cliente: ' || got; end if;

  select id into m3 from public.locacao_movimentos where radio_id = r3 and volta_dia is null;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','perda','contrato_id','%s','movimento_id','%s','dia','%s','motivo','x'))::text$q$, v_c, m3, hoje - 1));
  n := n + 1; if got <> 'ERRO LR005' then falhas := falhas + 1; r := r || E'\n 25 perda sem motivo: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','perda','contrato_id','%s','movimento_id','%s','dia','%s','motivo','cliente perdeu'))::text$q$, v_c, m3, hoje - 1));
  n := n + 1; if got not like '{%' or (select perdido_em from public.locacao_radios where id = r3) <> hoje - 1 or not (select perdido and volta_dia = hoje - 1 from public.locacao_movimentos where id = m3)
    then falhas := falhas + 1; r := r || E'\n 26 perda no contrato: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r3, hoje));
  n := n + 1; if got <> 'ERRO LR074' then falhas := falhas + 1; r := r || E'\n 27 sair perdido: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','desfazer_volta','movimento_id','%s','motivo','engano de teste'))::text$q$, m3));
  n := n + 1; if got not like '{%' or (select perdido_em from public.locacao_radios where id = r3) is not null or (select perdido from public.locacao_movimentos where id = m3)
    then falhas := falhas + 1; r := r || E'\n 28 desfazer perda: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_gravar(jsonb_build_object('acao','perder','id','%s','dia','%s','motivo','sumiu'))::text$q$, r3, hoje));
  n := n + 1; if got <> 'ERRO LR027' then falhas := falhas + 1; r := r || E'\n 29 perder na prateleira um que esta fora: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_gravar(jsonb_build_object('acao','achado','id','%s','motivo','engano de teste'))::text$q$, r5));
  n := n + 1; if got <> 'ERRO LR075' then falhas := falhas + 1; r := r || E'\n 30 achado sem estar perdido: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_gravar(jsonb_build_object('acao','perder','id','%s','dia','%s','motivo','sumiu da prateleira'))::text$q$, r5, hoje));
  n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 31 perder na prateleira: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_gravar(jsonb_build_object('acao','achado','id','%s','motivo','estava na gaveta'))::text$q$, r5));
  n := n + 1; if got not like '{%' or (select perdido_em from public.locacao_radios where id = r5) is not null then falhas := falhas + 1; r := r || E'\n 32 achado: ' || got; end if;

  got := pg_temp.tenta(z_auth, format($q$select string_agg(x ->> 'texto', ' | ') from jsonb_array_elements(public.locacao_radio_historico('%s')) x$q$, r1));
  -- do mais novo ao mais antigo; o cadastro fica na data dele (aluguel antigo registrado agora aparece antes)
  n := n + 1; if got not like '%Voltou do conserto%Foi para o conserto (OS-%Voltou de %Saiu para%' or got not like '%Cadastrado%' then falhas := falhas + 1; r := r || E'\n 33 historico r1: ' || left(got, 200); end if;
  got := pg_temp.tenta(z_auth, format($q$select string_agg(x ->> 'texto', ' | ') from jsonb_array_elements(public.locacao_radio_historico('%s')) x$q$, r5));
  n := n + 1; if got not like 'Achado: estava na gaveta | Dado como perdido%' then falhas := falhas + 1; r := r || E'\n 34 historico r5: ' || left(got, 200); end if;
  n := n + 1; if (select historico::text from public.locacao_contratos where id = v_c) not like '%Troca em%' then falhas := falhas + 1; r := r || E'\n 35 historico do contrato'; end if;

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_conserto_gravar(jsonb_build_object('acao','voltou','conserto_id','%s','dia','%s'))::text$q$, k3, hoje));
  n := n + 1; if got <> 'ERRO LR003' then falhas := falhas + 1; r := r || E'\n 36 financeiro grava conserto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select jsonb_array_length(public.locacao_radio_historico('%s')) > 0$q$, r1));
  n := n + 1; if got <> 'true' then falhas := falhas + 1; r := r || E'\n 37 financeiro le o historico: ' || got; end if;
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_historico('%s')::text$q$, r1));
  n := n + 1; if got <> 'ERRO LR001' then falhas := falhas + 1; r := r || E'\n 38 sem aba le o historico: ' || left(got, 60); end if;
  got := pg_temp.tenta(z_auth, 'select count(*) from public.locacao_consertos');
  n := n + 1; if got <> '0' then falhas := falhas + 1; r := r || E'\n 39 sem aba le a tabela de consertos: ' || got; end if;
  raise exception 'ENSAIO locacao L2 (tudo desfeito): % conferências, % falha(s)%', n, falhas, r;
end
$t$;
