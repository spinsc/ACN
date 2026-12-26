-- Ensaio do locacao_l1.sql: rodar numa transação que se DESFAZ.
-- begin; set local lock_timeout='3s'; <locacao_l1.sql>; <este arquivo>; rollback;
-- Usa só a conta de teste, mudando as abas, o perfil e o "Ver valores" dela dentro da transação. Nada fica.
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
  z_auth uuid; z_id uuid; cli uuid; got text; v_c uuid; v_c2 uuid; r1 uuid; r2 uuid; r3 uuid; m1 uuid; m2 uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ini date := (now() at time zone 'America/Sao_Paulo')::date - 40;
  esp text;
begin
  select u.auth_id, u.id into z_auth, z_id from public.auth_usuarios u where u.email = 'zzteste@teste.acn.invalid';
  select c.id into cli from public.clientes c order by c.id limit 1;
  if z_auth is null or cli is null then raise exception 'ENSAIO: faltou a conta de teste ou um cliente'; end if;

  -- 0: nem a chave pública executa nada; as internas, ninguém
  n := n + 1;
  if has_function_privilege('anon', 'public.locacao_ler(uuid)', 'execute') or has_function_privilege('anon', 'public.locacao_radio_gravar(jsonb)', 'execute')
     or has_function_privilege('anon', 'public.locacao_contrato_gravar(jsonb)', 'execute') or has_function_privilege('anon', 'public.locacao_movimento_gravar(jsonb)', 'execute')
     or has_function_privilege('authenticated', 'public.locacao_ator()', 'execute') or has_function_privilege('authenticated', 'public.locacao_anotar(uuid, jsonb, text)', 'execute')
  then falhas := falhas + 1; r := r || E'\n direito de execução sobrando'; end if;

  -- 1: quem não tem Telecom nem Financeiro não lê
  update public.auth_usuarios set perfil = 'Compras', abas_permitidas = '["compras"]'::jsonb, ver_valores = true where id = z_id;
  got := pg_temp.tenta(z_auth, 'select public.locacao_ler()::text'); n := n + 1; if got <> 'ERRO LR001' then falhas := falhas + 1; r := r || E'\n 1 sem aba le: ' || left(got, 60); end if;

  -- 2: só Financeiro lê mas não cadastra
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, 'select (public.locacao_ler() ->> ''pode_gravar'')'); n := n + 1; if got <> 'false' then falhas := falhas + 1; r := r || E'\n 2 financeiro pode_gravar: ' || got; end if;
  got := pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar('{"acao":"criar","series":["ZZ-1"],"modelo":"ZZ"}'::jsonb)::text$q$); n := n + 1; if got <> 'ERRO LR003' then falhas := falhas + 1; r := r || E'\n 3 financeiro cria radio: ' || got; end if;

  -- daqui em diante, Telecom com "Ver valores"
  update public.auth_usuarios set abas_permitidas = '["telecom"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar('{"acao":"criar","series":["ZZ-001"," zz-002 ","ZZ-003"],"modelo":"Radio ZZ"}'::jsonb) ->> 'criados'$q$); n := n + 1; if got <> '3' then falhas := falhas + 1; r := r || E'\n 4 criar 3 radios: ' || got; end if;
  got := pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar('{"acao":"criar","series":["zz 001"],"modelo":"Radio ZZ"}'::jsonb)::text$q$); n := n + 1; if got <> 'ERRO LR025' then falhas := falhas + 1; r := r || E'\n 5 serie repetida: ' || got; end if;
  got := pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar('{"acao":"criar","series":["ZZ-9","ZZ-9"],"modelo":"Radio ZZ"}'::jsonb)::text$q$); n := n + 1; if got <> 'ERRO LR024' then falhas := falhas + 1; r := r || E'\n 6 repetida na lista: ' || got; end if;
  select id into r1 from public.locacao_radios where serie_norm = 'ZZ001'; select id into r2 from public.locacao_radios where serie_norm = 'ZZ002'; select id into r3 from public.locacao_radios where serie_norm = 'ZZ003';
  n := n + 1; if r2 is null or (select serie from public.locacao_radios where id = r2) <> 'zz-002' then falhas := falhas + 1; r := r || E'\n 7 espacos nas pontas'; end if;

  got := pg_temp.tenta(z_auth, $q$select public.locacao_radio_gravar('{"acao":"criar","series":["--"],"modelo":"ZZ"}'::jsonb)::text$q$); n := n + 1; if got <> 'ERRO LR021' then falhas := falhas + 1; r := r || E'\n 7b serie so com traco: ' || got; end if;

  -- contrato
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','%s','cobrar_desde','%s','valor','100.00')) ->> 'numero'$q$, cli, ini, ini)); n := n + 1; if got not like 'LC-%' then falhas := falhas + 1; r := r || E'\n 8 criar contrato: ' || got; end if;
  select id into v_c from public.locacao_contratos where criado_por_id = z_id order by criado_em desc limit 1;
  n := n + 1; if (select historico::text from public.locacao_contratos where id = v_c) like '%100%' then falhas := falhas + 1; r := r || E'\n 9 valor no historico'; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','XYZ','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','%s','cobrar_desde','%s'))::text$q$, cli, ini, ini)); n := n + 1; if got <> 'ERRO LR033' then falhas := falhas + 1; r := r || E'\n 10 empresa errada: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','ACN','cliente_id','%s','preco_modo','por_radio','dia_vencimento',10,'inicio','%s','cobrar_desde','%s'))::text$q$, cli, ini, ini - 40)); n := n + 1; if got <> 'ERRO LR038' then falhas := falhas + 1; r := r || E'\n 11 cobrar antes do inicio: ' || got; end if;

  -- saída e volta
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s','%s'),'dia','%s')) ->> 'saidas'$q$, v_c, r1, r2, ini + 1)); n := n + 1; if got <> '2' then falhas := falhas + 1; r := r || E'\n 12 saida de 2: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r1, ini + 2)); n := n + 1; if got <> 'ERRO LR060' then falhas := falhas + 1; r := r || E'\n 13 radio ja fora: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r3, hoje + 1)); n := n + 1; if got <> 'ERRO LR043' then falhas := falhas + 1; r := r || E'\n 14 dia futuro: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r3, ini - 1)); n := n + 1; if got <> 'ERRO LR054' then falhas := falhas + 1; r := r || E'\n 15 antes do inicio: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_radio_gravar(jsonb_build_object('acao','tirar_de_uso','id','%s','motivo','quebrado'))::text$q$, r1)); n := n + 1; if got <> 'ERRO LR027' then falhas := falhas + 1; r := r || E'\n 16 tirar de uso com cliente: ' || got; end if;
  select id into m1 from public.locacao_movimentos where radio_id = r1; select id into m2 from public.locacao_movimentos where radio_id = r2;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, m1, ini)); n := n + 1; if got <> 'ERRO LR062' then falhas := falhas + 1; r := r || E'\n 17 volta antes da saida: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',jsonb_build_array('%s'),'dia','%s')) ->> 'voltas'$q$, v_c, m1, ini + 10)); n := n + 1; if got <> '1' then falhas := falhas + 1; r := r || E'\n 18 volta: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r1, ini + 9)); n := n + 1; if got <> 'ERRO LR061' then falhas := falhas + 1; r := r || E'\n 19 sair antes de ter voltado: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s')) ->> 'saidas'$q$, v_c, r1, ini + 10)); n := n + 1; if got <> '1' then falhas := falhas + 1; r := r || E'\n 20 sair no mesmo dia da volta: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','desfazer_volta','movimento_id','%s','motivo','engano de teste'))::text$q$, m1)); n := n + 1; if got <> 'ERRO LR052' then falhas := falhas + 1; r := r || E'\n 21 desfazer volta com o radio fora: ' || got; end if;

  -- acessórios e encerramento
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','acessorio','contrato_id','%s','tipo','saida','descricao','Bateria ZZ','quantidade',5,'dia','%s'))::text$q$, v_c, ini + 2)); n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 22 acessorio sai: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','acessorio','contrato_id','%s','tipo','volta','descricao','bateria zz ','quantidade',7,'dia','%s'))::text$q$, v_c, ini + 3)); n := n + 1; if got <> 'ERRO LR053' then falhas := falhas + 1; r := r || E'\n 23 volta mais do que saiu: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','encerrar','id','%s','dia','%s'))::text$q$, v_c, hoje)); n := n + 1; if got <> 'ERRO LR045' then falhas := falhas + 1; r := r || E'\n 24 encerrar com radio fora: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','volta','contrato_id','%s','movimento_ids',(select jsonb_agg(id) from public.locacao_movimentos where contrato_id = '%s' and volta_dia is null),'dia','%s')) ->> 'voltas'$q$, v_c, v_c, ini + 20)); n := n + 1; if got <> '2' then falhas := falhas + 1; r := r || E'\n 25 volta dos dois: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','encerrar','id','%s','dia','%s'))::text$q$, v_c, hoje)); n := n + 1; if got <> 'ERRO LR046' then falhas := falhas + 1; r := r || E'\n 26 encerrar com acessorio fora: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','acessorio','contrato_id','%s','tipo','volta','descricao','Bateria ZZ','quantidade',5,'dia','%s'))::text$q$, v_c, ini + 20)); n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 27 acessorio volta: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','encerrar','id','%s','dia','%s'))::text$q$, v_c, ini + 19)); n := n + 1; if got <> 'ERRO LR044' then falhas := falhas + 1; r := r || E'\n 28 encerrar antes da ultima volta: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','encerrar','id','%s','dia','%s'))::text$q$, v_c, hoje)); n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 29 encerrar: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_movimento_gravar(jsonb_build_object('acao','saida','contrato_id','%s','radio_ids',jsonb_build_array('%s'),'dia','%s'))::text$q$, v_c, r3, hoje)); n := n + 1; if got <> 'ERRO LR031' then falhas := falhas + 1; r := r || E'\n 30 saida em encerrado: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','reabrir','id','%s','motivo','engano de teste'))::text$q$, v_c)); n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 31 reabrir: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','cancelar','id','%s','motivo','engano de teste'))::text$q$, v_c)); n := n + 1; if got <> 'ERRO LR048' then falhas := falhas + 1; r := r || E'\n 32 cancelar com movimento: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','criar','empresa','DETECH','cliente_id','%s','preco_modo','fixo','dia_vencimento',5,'inicio','%s','cobrar_desde','%s')) ->> 'id'$q$, cli, ini, ini)); n := n + 1; if got like 'ERRO%' then falhas := falhas + 1; r := r || E'\n 33 contrato sem preco: ' || got; else v_c2 := got::uuid; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','cancelar','id','%s','motivo','engano de teste'))::text$q$, v_c2)); n := n + 1; if got not like '{%' then falhas := falhas + 1; r := r || E'\n 34 cancelar vazio: ' || got; end if;

  -- preço: mudar pede motivo; sem "Ver valores" não informa nem vê
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','120'))::text$q$, v_c)); n := n + 1; if got <> 'ERRO LR005' then falhas := falhas + 1; r := r || E'\n 35 mudar preco sem motivo: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select (public.locacao_ler() -> 'contratos') @> jsonb_build_array(jsonb_build_object('id','%s','valor',100))$q$, v_c)); n := n + 1; if got <> 'true' then falhas := falhas + 1; r := r || E'\n 36 le o preco: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','editar','id','%s','atualizado_em',(select atualizado_em from public.locacao_contratos where id = '%s'),'empresa','ACN','cliente_id','%s','preco_modo','fixo','dia_vencimento',10,'inicio','%s','cobrar_desde','%s'))::text$q$, v_c, v_c, cli, ini, ini)); n := n + 1; if got <> 'ERRO LR063' then falhas := falhas + 1; r := r || E'\n 36b trocar o jeito na edicao: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','900','preco_modo','fixo','motivo','passou a valor fechado'))::text$q$, v_c)); n := n + 1; if got not like '{%' or (select preco_modo from public.locacao_contratos where id = v_c) <> 'fixo' then falhas := falhas + 1; r := r || E'\n 36c mudar preco e jeito: ' || got; end if;
  n := n + 1; if (select count(*) from public.locacao_precos_historico where contrato_id = v_c) <> 2 or (select historico::text from public.locacao_contratos where id = v_c) like '%valor fechado%' then falhas := falhas + 1; r := r || E'\n 36d historico do preco'; end if;
  got := pg_temp.tenta(z_auth, format($q$select jsonb_array_length(public.locacao_ler('%s') -> 'detalhe' -> 'precos')$q$, v_c)); n := n + 1; if got <> '2' then falhas := falhas + 1; r := r || E'\n 36e le os precos: ' || got; end if;
  update public.auth_usuarios set ver_valores = false where id = z_id;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_contrato_gravar(jsonb_build_object('acao','preco','id','%s','valor','120','motivo','teste de preco'))::text$q$, v_c)); n := n + 1; if got <> 'ERRO LR030' then falhas := falhas + 1; r := r || E'\n 37 sem valores muda preco: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select (select x from jsonb_array_elements(public.locacao_ler() -> 'contratos') x where x ->> 'id' = '%s') ->> 'valor' is null and (select x from jsonb_array_elements(public.locacao_ler() -> 'contratos') x where x ->> 'id' = '%s') ->> 'tem_preco' = 'true'$q$, v_c, v_c)); n := n + 1; if got <> 'true' then falhas := falhas + 1; r := r || E'\n 38 sem valores ve o preco: ' || got; end if;
  got := pg_temp.tenta(z_auth, 'select count(*) from public.locacao_contratos_valores'); n := n + 1; if got <> '0' then falhas := falhas + 1; r := r || E'\n 39 sem valores le a tabela: ' || got; end if;
  got := pg_temp.tenta(z_auth, 'select count(*) from public.locacao_precos_historico'); n := n + 1; if got <> '0' then falhas := falhas + 1; r := r || E'\n 39b sem valores le o historico de preco: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_ler('%s') -> 'detalhe' ->> 'precos' is null$q$, v_c)); n := n + 1; if got <> 'true' then falhas := falhas + 1; r := r || E'\n 39c sem valores recebe os precos: ' || got; end if;

  -- gravar direto na tabela é recusado, até para quem cadastra
  got := pg_temp.tenta(z_auth, $q$insert into public.locacao_radios (serie, modelo) values ('ZZ-direto', 'x') returning serie$q$); n := n + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; r := r || E'\n 40 insert direto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format($q$select public.locacao_ler('%s') -> 'detalhe' -> 'movimentos' is not null$q$, v_c)); n := n + 1; if got <> 'true' then falhas := falhas + 1; r := r || E'\n 41 detalhe: ' || got; end if;

  raise exception 'ENSAIO locacao L1 (tudo desfeito): % conferências, % falha(s)%', n, falhas, r;
end
$t$;
