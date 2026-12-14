-- Teste da carga do saldo (estoque_carregar_saldo.sql, 14/12/2026). Roda com itens ZZTESTE inventados, dentro de um bloco que termina em erro de propósito:
-- o banco desfaz TUDO. O resultado vem na mensagem ("TESTE CARGA DO SALDO — N falha(s)"). Cada linha: ok ou << FALHA.
-- Para ensaiar ANTES de aplicar, cole o conteúdo de estoque_carregar_saldo.sql na frente deste arquivo, na MESMA execução: a função nasce e some junto com o resto.
set local lock_timeout = '1500ms';
do $teste$
declare
  rel text := ''; falhas int := 0; ok boolean; n int; s text; q numeric; q2 numeric;
  a uuid := '00000000-0000-4000-8000-00000000cc01'; b uuid := '00000000-0000-4000-8000-00000000cc02'; d uuid := '00000000-0000-4000-8000-00000000cc03';
  r jsonb;
begin
  insert into public.cadastro_itens (id, codigo, nome, unidade, ativo, controla_estoque, estoque_atual, estoque_minimo, estoque_ideal, local_estoque) values
    (a, 'ZZT-CS-A', 'ZZTESTE Carga A', 'UN', true, true, 5, 10, 20, 'A-01'),
    (b, 'ZZT-CS-B', 'ZZTESTE Carga B', 'UN', true, false, 0, null, null, null),
    (d, 'ZZT-CS-D', 'ZZTESTE Carga D (desativado)', 'UN', false, false, 0, null, null, null);

  -- 1) carga normal: A já controlado, B entra no controle com endereço
  r := public.estoque_carregar_saldo(jsonb_build_array(
    jsonb_build_object('item_id', a, 'quantidade', 7, 'local', null, 'saldo_visto', 5),
    jsonb_build_object('item_id', b, 'quantidade', 3.5, 'local', '  z-01   alto ', 'saldo_visto', 0)), 'zz@teste', 'ZZTESTE');
  select estoque_atual, local_estoque into q, s from public.cadastro_itens where id = a;
  ok := (r ->> 'ok')::boolean and q = 7 and s = 'A-01';
  rel := rel || format(E'1a A: saldo %s (7), endereço %s (A-01 intacto) %s\n', q, s, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  select estoque_atual, local_estoque into q, s from public.cadastro_itens where id = b;
  select count(*) into n from public.cadastro_itens where id = b and controla_estoque;
  ok := q = 3.5 and s = 'Z-01 ALTO' and n = 1;
  rel := rel || format(E'1b B: saldo %s (3.5), endereço "%s" (Z-01 ALTO), sob controle %s %s\n', q, s, n, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  select count(*) into n from public.estoque_movimentos where item_id in (a, b) and tipo = 'contagem' and motivo = 'contagem' and criado_por_nome = 'ZZTESTE';
  select saldo_anterior into q from public.estoque_movimentos where item_id = a order by criado_em desc limit 1;
  ok := n = 2 and q = 5;
  rel := rel || format(E'1c extrato: %s contagens (2), saldo de antes de A %s (5) %s\n', n, q, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  ok := (r -> 'linhas' -> 0 ->> 'entrou')::boolean = false and (r -> 'linhas' -> 1 ->> 'entrou')::boolean and (r -> 'linhas' -> 0 ->> 'no_minimo')::boolean and not (r -> 'linhas' -> 1 ->> 'no_minimo')::boolean;
  rel := rel || format(E'1d resposta: só B entrou; só A no mínimo: %s\n', case when ok then 'ok' else '<< FALHA ' || r::text end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  select count(*) into n from public.almoxarifado_solicitacoes_reposicao where item_id = a;
  rel := rel || format(E'1e nenhuma reposição pedida sozinha: %s (0) %s\n', n, case when n = 0 then 'ok' else '<< FALHA' end); if n <> 0 then falhas := falhas + 1; end if;

  -- 2) saldo que mudou depois da conferência: recusa o bloco INTEIRO, inclusive a linha boa que vinha antes
  begin
    r := public.estoque_carregar_saldo(jsonb_build_array(
      jsonb_build_object('item_id', b, 'quantidade', 9, 'saldo_visto', 3.5),
      jsonb_build_object('item_id', a, 'quantidade', 9, 'saldo_visto', 5)), 'zz@teste', 'ZZTESTE');
    ok := false; s := 'passou';
  exception when others then ok := sqlstate = 'CS004'; s := sqlstate || ' ' || sqlerrm; end;
  select estoque_atual into q from public.cadastro_itens where id = b; select estoque_atual into q2 from public.cadastro_itens where id = a;
  ok := ok and q = 3.5 and q2 = 7;
  rel := rel || format(E'2 saldo mudou: %s; B=%s (3.5), A=%s (7) %s\n', s, q, q2, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;

  -- 3) item desativado: recusa e nada muda
  begin
    r := public.estoque_carregar_saldo(jsonb_build_array(jsonb_build_object('item_id', b, 'quantidade', 9), jsonb_build_object('item_id', d, 'quantidade', 1)), null, null);
    ok := false; s := 'passou';
  exception when others then ok := sqlstate = 'CS002'; s := sqlstate; end;
  select estoque_atual into q from public.cadastro_itens where id = b; select count(*) into n from public.cadastro_itens where id = d and controla_estoque;
  ok := ok and q = 3.5 and n = 0;
  rel := rel || format(E'3 desativado: %s; B=%s (3.5), D sob controle %s (0) %s\n', s, q, n, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;

  -- 4) quantidade negativa e quantidade ausente
  begin
    r := public.estoque_carregar_saldo(jsonb_build_array(jsonb_build_object('item_id', b, 'quantidade', -1)), null, null); ok := false; s := 'passou';
  exception when others then ok := sqlstate = 'CS003'; s := sqlstate; end;
  rel := rel || format(E'4a negativa: %s %s\n', s, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  begin
    r := public.estoque_carregar_saldo(jsonb_build_array(jsonb_build_object('item_id', b)), null, null); ok := false; s := 'passou';
  exception when others then ok := sqlstate = 'CS003'; s := sqlstate; end;
  select estoque_atual into q from public.cadastro_itens where id = b;
  ok := ok and q = 3.5;
  rel := rel || format(E'4b sem quantidade não vira zero: %s; B=%s (3.5) %s\n', s, q, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;

  -- 5) lista vazia e item repetido: recusa com frase, sem gravar
  r := public.estoque_carregar_saldo('[]'::jsonb, null, null);
  ok := r ->> 'erro' = 'Nenhuma linha para gravar.';
  r := public.estoque_carregar_saldo(jsonb_build_array(jsonb_build_object('item_id', b, 'quantidade', 1), jsonb_build_object('item_id', b, 'quantidade', 2)), null, null);
  select estoque_atual into q from public.cadastro_itens where id = b;
  ok := ok and r ->> 'erro' = 'O mesmo item veio em duas linhas.' and q = 3.5;
  rel := rel || format(E'5 vazia e repetido: %s; B=%s (3.5) %s\n', r ->> 'erro', q, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;

  -- 6) quem pode executar
  ok := not has_function_privilege('anon', 'public.estoque_carregar_saldo(jsonb, text, text)', 'execute')
        and has_function_privilege('authenticated', 'public.estoque_carregar_saldo(jsonb, text, text)', 'execute');
  select count(*) into n from pg_proc where proname = 'estoque_carregar_saldo' and prosecdef;
  ok := ok and n = 0;
  rel := rel || format(E'6 chave pública não executa, quem entrou executa, roda com o poder de quem chama: %s\n', case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;

  raise exception E'TESTE CARGA DO SALDO — % falha(s)\n%', falhas, rel;
end
$teste$;
