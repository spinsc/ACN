-- Teste da proteção do extrato e do saldo (estoque_protege_extrato.sql, item 6.4, 16/12/2026). Roda com itens e OP ZZTESTE inventados, como quem entrou no sistema,
-- dentro de um bloco que termina em erro de propósito: o banco desfaz TUDO. O resultado vem na mensagem ("TESTE PROTECAO DO ESTOQUE — N falha(s)").
-- Para ensaiar ANTES de aplicar, cole o conteúdo de estoque_protege_extrato.sql na frente deste arquivo, na MESMA execução: a proteção nasce e some junto.
do $teste$
declare
  rel text := ''; falhas int := 0; ok boolean; s text; r jsonb; n int; q numeric; q2 numeric; t text; admin_auth text;
  a uuid := '00000000-0000-4000-8000-00000000bb01'; b uuid := '00000000-0000-4000-8000-00000000bb02'; novo uuid := '00000000-0000-4000-8000-00000000bb03';
  op uuid; mov uuid;
begin
  select auth_id::text into admin_auth from public.auth_usuarios where perfil = 'Admin' and coalesce(ativo, false) and auth_id is not null limit 1;
  insert into public.cadastro_itens (id, codigo, nome, unidade, ativo, controla_estoque, estoque_atual) values
    (a, 'ZZT-64-A', 'ZZTESTE Protege A', 'UN', true, true, 10),
    (b, 'ZZT-64-B', 'ZZTESTE Protege B', 'UN', true, true, 3);
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto) values ('ZZTESTE-64-1', 'ZZTESTE', 'Aguardando Almox', 'Adaptação') returning id into op;

  -- tudo daqui até o "reset role" é feito como quem entrou pela tela
  perform set_config('request.jwt.claims', json_build_object('sub', admin_auth, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) o caminho da tela continua: entrada, saída e contagem pela função
  r := public.estoque_movimentar(p_item_id => a, p_tipo => 'entrada', p_quantidade => 5, p_motivo => 'compra', p_criado_por_nome => 'ZZTESTE');
  r := public.estoque_movimentar(p_item_id => a, p_tipo => 'saida', p_quantidade => 2, p_motivo => 'retirada', p_criado_por_nome => 'ZZTESTE');
  select estoque_atual into q from public.cadastro_itens where id = a;
  r := public.estoque_movimentar(p_item_id => a, p_tipo => 'contagem', p_quantidade => 20, p_motivo => 'contagem', p_criado_por_nome => 'ZZTESTE');
  select estoque_atual into q2 from public.cadastro_itens where id = a;
  select count(*) into n from public.estoque_movimentos where item_id = a;
  ok := q = 13 and q2 = 20 and n = 3 and (r ->> 'ok')::boolean;
  rel := rel || format(E'1 entrada, saída e contagem pela função: %s (13) e %s (20), %s linhas no extrato (3) %s\n', q, q2, n, case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  -- 2) a baixa do kit continua (roda com o poder de quem chama e chama a função)
  r := public.estoque_baixar_kit(op, 'ZZTESTE-64-1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 4)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into q from public.cadastro_itens where id = a;
  ok := coalesce((r ->> 'ok')::boolean, false) and q = 16;
  rel := rel || format(E'2 baixa do kit: A=%s (16), resposta %s %s\n', q, coalesce(r ->> 'erro', 'ok'), case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  -- 3) a carga por planilha continua (coloca sob controle, anota o endereço e grava a contagem)
  r := public.estoque_carregar_saldo(jsonb_build_array(jsonb_build_object('item_id', b, 'quantidade', 7, 'local', 'A-01', 'saldo_visto', 3)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into q from public.cadastro_itens where id = b; select local_estoque into s from public.cadastro_itens where id = b;
  ok := coalesce((r ->> 'ok')::boolean, false) and q = 7 and s = 'A-01';
  rel := rel || format(E'3 carga por planilha: B=%s (7), endereço %s (A-01) %s\n', q, s, case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  -- 4) o extrato: alterar, apagar, lançar por fora e esvaziar são recusados
  select id into mov from public.estoque_movimentos where item_id = a limit 1;
  begin update public.estoque_movimentos set quantidade = 999 where id = mov; t := 'gravou'; exception when others then t := sqlstate; end;
  rel := rel || format(E'4a alterar linha do extrato: %s %s\n', t, case when t = '42501' then 'ok' else '<< FALHA' end); if t <> '42501' then falhas := falhas + 1; end if;
  begin delete from public.estoque_movimentos where id = mov; t := 'apagou'; exception when others then t := sqlstate; end;
  rel := rel || format(E'4b apagar linha do extrato: %s %s\n', t, case when t = '42501' then 'ok' else '<< FALHA' end); if t <> '42501' then falhas := falhas + 1; end if;
  begin
    insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois) values (a, 'ZZTESTE falso', 'entrada', 1, 0, 1); t := 'gravou';
  exception when others then t := sqlstate; end;
  rel := rel || format(E'4c lançar linha falsa: %s %s\n', t, case when t = '42501' then 'ok' else '<< FALHA' end); if t <> '42501' then falhas := falhas + 1; end if;
  begin truncate public.estoque_movimentos; t := 'esvaziou'; exception when others then t := sqlstate; end;
  rel := rel || format(E'4d esvaziar o extrato: %s %s\n', t, case when t = '42501' then 'ok' else '<< FALHA' end); if t <> '42501' then falhas := falhas + 1; end if;

  -- 5) o saldo direto no cadastro é recusado, nos dois estados
  begin update public.cadastro_itens set estoque_atual = 999 where id = a; t := 'gravou'; exception when others then t := sqlerrm; end;
  rel := rel || format(E'5a mudar o saldo direto: %s %s\n', left(t, 60), case when t like 'O saldo do estoque%' then 'ok' else '<< FALHA' end); if t not like 'O saldo do estoque%' then falhas := falhas + 1; end if;
  begin update public.cadastro_itens set estoque_inacabado = 999 where id = a; t := 'gravou'; exception when others then t := sqlerrm; end;
  rel := rel || format(E'5b mudar o saldo inacabado direto: %s %s\n', left(t, 60), case when t like 'O saldo do estoque%' then 'ok' else '<< FALHA' end); if t not like 'O saldo do estoque%' then falhas := falhas + 1; end if;
  begin
    insert into public.cadastro_itens (id, codigo, nome, unidade, ativo, estoque_atual) values (novo, 'ZZT-64-N', 'ZZTESTE com saldo', 'UN', true, 5); t := 'gravou';
  exception when others then t := sqlerrm; end;
  rel := rel || format(E'5c item novo já com saldo: %s %s\n', left(t, 60), case when t like 'Item novo nasce sem saldo%' then 'ok' else '<< FALHA' end); if t not like 'Item novo nasce sem saldo%' then falhas := falhas + 1; end if;

  -- 6) o resto do cadastro grava como sempre
  begin
    update public.cadastro_itens set local_estoque = 'B-02', estoque_minimo = 1, estoque_ideal = 4, controla_estoque = true where id = a;
    update public.cadastro_itens set estoque_atual = 16, descricao = 'mesmo saldo' where id = a;
    insert into public.cadastro_itens (id, codigo, nome, unidade, ativo) values (novo, 'ZZT-64-N', 'ZZTESTE sem saldo', 'UN', true);
    t := 'gravou';
  exception when others then t := sqlerrm; end;
  select estoque_atual into q from public.cadastro_itens where id = a;
  ok := t = 'gravou' and q = 16;
  rel := rel || format(E'6 endereço, mínimo, ideal, mesmo saldo e item novo sem saldo: %s, A=%s (16) %s\n', left(t, 60), q, case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  -- 7) quem não tem sessão válida não movimenta, mesmo com a função gravando com o poder do dono
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  r := public.estoque_movimentar(p_item_id => a, p_tipo => 'contagem', p_quantidade => 0, p_motivo => 'contagem');
  perform set_config('request.jwt.claims', json_build_object('sub', admin_auth, 'role', 'authenticated')::text, true);
  select estoque_atual into q from public.cadastro_itens where id = a;
  ok := coalesce(r ->> 'erro', '') like 'Sua sessão expirou%' and q = 16;
  rel := rel || format(E'7 sessão inválida: %s, A=%s (16) %s\n', coalesce(r ->> 'erro', r::text), q, case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  reset role;

  -- 8) direitos: a chave pública não executa nem escreve; quem entrou só lê o extrato
  ok := not has_function_privilege('anon', 'public.estoque_movimentar(uuid,text,numeric,text,text,text,text,text,text,text,text,text)', 'execute')
    and has_function_privilege('authenticated', 'public.estoque_movimentar(uuid,text,numeric,text,text,text,text,text,text,text,text,text)', 'execute')
    and has_table_privilege('authenticated', 'public.estoque_movimentos', 'SELECT')
    and not has_table_privilege('authenticated', 'public.estoque_movimentos', 'INSERT,UPDATE,DELETE,TRUNCATE')
    and not has_table_privilege('anon', 'public.estoque_movimentos', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE');
  rel := rel || format(E'8 direitos da função e do extrato %s\n', case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  -- 9) o corpo da função é o que estava no ar, fora o bloco 6.4 (assinatura do corpo antigo, sem contar espaços)
  select md5(btrim(regexp_replace(split_part(prosrc, '  -- [6.4 inicio]', 1) || split_part(prosrc, '-- [6.4 fim]', 2), '\s+', ' ', 'g'))), case when prosecdef then 'dono' else 'quem chama' end
    into s, t from pg_proc where oid = 'public.estoque_movimentar(uuid,text,numeric,text,text,text,text,text,text,text,text,text)'::regprocedure;
  ok := s = '9153a4a9a507766381155246cc7e8178' and t = 'dono';
  rel := rel || format(E'9 corpo igual ao anterior fora o bloco novo (%s), grava com o poder do %s %s\n', s, t, case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  -- 10) o renome de usuário continua alcançando o extrato: roda com o poder do dono da tabela
  select p.prosecdef and pg_get_userbyid(p.proowner) = (select pg_get_userbyid(relowner) from pg_class where oid = 'public.estoque_movimentos'::regclass)
    into ok from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'pessoa_propagar_nome';
  rel := rel || format(E'10 o renome de usuário continua gravando no extrato %s\n', case when ok then 'ok' else '<< FALHA' end); if ok is not true then falhas := falhas + 1; end if;

  raise exception E'TESTE PROTECAO DO ESTOQUE — % falha(s)\n%', falhas, rel;
end
$teste$;
