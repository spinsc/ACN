-- Teste de comercial_avisos_de_venda.sql. TUDO é desfeito no fim (o bloco termina em erro de propósito e a transação não fecha): o relatório vem na mensagem "TESTE AVISOS".
-- Como usar (execute_sql): cole, na ordem, "begin; set local lock_timeout = '3s';", o conteúdo de comercial_avisos_de_venda.sql e este arquivo. Se a migração já foi aplicada,
-- cole só "begin; set local lock_timeout = '3s';" e este arquivo. Usa OPs inventadas (ZZT…) e dois usuários reais só como destinatários (nada fica gravado).
do $teste$
declare
  u1 uuid; u2 uuid; u1_auth uuid; n1 text; ok int := 0; falhas text := '';
  card uuid := gen_random_uuid();
  a uuid; b uuid; c uuid; d uuid;
  quantas int;
begin
  select id, auth_id, nome into u1, u1_auth, n1 from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' and nome !~* '^zzteste' order by nome limit 1;
  select id into u2 from public.auth_usuarios where ativo and id <> u1 and nome !~* '^zzteste' order by nome limit 1;

  insert into public.oples (opl, status_geral, responsavel_comercial) values ('ZZT9001.2612/01', 'Aguardando Inicio Producao', n1) returning id into a;
  insert into public.oples (opl, status_geral, responsavel_comercial) values ('ZZT9001.2612/02', 'Aguardando Inicio Producao', n1) returning id into b;
  insert into public.oples (opl, status_geral, responsavel_comercial) values ('ZZT9001.2612/03', 'Aguardando Inicio Producao', n1) returning id into c;
  update public.oples set responsavel_comercial_pessoa_id = u1 where id in (a, b, c) and responsavel_comercial_pessoa_id is null;

  -- 1. a primeira unidade pronta avisa o vendedor, uma vez
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = a;
  select count(*) into quantas from public.mencoes where mencionado_id = u1::text and campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%';
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 1 primeira pronta: ' || quantas; end if;

  -- 2. a segunda unidade da mesma venda não repete
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = b;
  select count(*) into quantas from public.mencoes where mencionado_id = u1::text and campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%';
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 2 não repete: ' || quantas; end if;

  -- 3. lida a anterior, a próxima pronta avisa de novo
  update public.mencoes set lida = true where mencionado_id = u1::text and campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%';
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = c;
  select count(*) into quantas from public.mencoes where mencionado_id = u1::text and campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%';
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 3 lida e ainda pendente não repete: ' || quantas; end if;
  update public.oples set status_geral = 'Aguarda Emissao NF' where id in (a, b);
  select count(*) into quantas from public.mencoes where campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%' and not coalesce(resolvida, false);
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 4a fica: ' || quantas; end if;
  update public.oples set status_geral = 'Aguarda Emissao NF' where id = c;
  select count(*) into quantas from public.mencoes where campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%' and not coalesce(resolvida, false);
  if quantas = 0 then ok := ok + 1; else falhas := falhas || ' | 4b encerra: ' || quantas; end if;
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = c;
  select count(*) into quantas from public.mencoes where mencionado_id = u1::text and campo = 'liberar_fiscal' and contexto_id like 'ZZT9001%';
  if quantas = 2 then ok := ok + 1; else falhas := falhas || ' | 4c voltou a ter o que liberar: ' || quantas; end if;
  update public.oples set status_geral = 'Aguarda Emissao NF' where id = c;
  update public.oples set status_geral = 'Faturado e Disponivel para Entrega' where id in (a, b);
  select count(*) into quantas from public.mencoes where mencionado_id = u1::text and campo = 'nota_emitida' and contexto_id like 'ZZT9001%';
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 5 nota: ' || quantas; end if;
  update public.oples set status_geral = 'Faturado' where id in (a, b);
  select count(*) into quantas from public.mencoes where campo = 'nota_emitida' and contexto_id like 'ZZT9001%' and not coalesce(resolvida, false);
  if quantas = 0 then ok := ok + 1; else falhas := falhas || ' | 5b entrega encerra: ' || quantas; end if;

  -- 6. quem moveu não se avisa; sem card, o número é a venda; com card, o card é a venda
  insert into public.oples (opl, status_geral, responsavel_comercial_pessoa_id, vendedor_pessoa_id) values ('ZZT9002.2612', 'Aguardando Inicio Producao', u1, u2) returning id into d;
  perform set_config('request.jwt.claims', json_build_object('sub', u1_auth::text, 'role', 'authenticated')::text, true);
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = d;
  perform set_config('request.jwt.claims', '', true);
  select count(*) into quantas from public.mencoes where campo = 'liberar_fiscal' and contexto_id = 'ZZT9002.2612' and mencionado_id = u1::text;
  if quantas = 0 then ok := ok + 1; else falhas := falhas || ' | 6a avisou quem moveu'; end if;
  select count(*) into quantas from public.mencoes where campo = 'liberar_fiscal' and contexto_id = 'ZZT9002.2612' and mencionado_id = u2::text;
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 6b o outro vendedor: ' || quantas; end if;

  if public.op_venda_chave('A1.2612/07', null) = 'A1.2612' and public.op_venda_chave('A1.2612/07', card::text) = card::text then ok := ok + 1;
  else falhas := falhas || ' | 7 chave da venda'; end if;

  -- 8. um erro no aviso não impede a OP de andar (falha forçada só para estas OPs inventadas)
  execute 'create function pg_temp.zzt_falha() returns trigger language plpgsql as $f$ begin if new.contexto_id like ''ZZT9003%'' then raise exception ''falha forçada''; end if; return new; end $f$';
  execute 'create trigger zzt_falha before insert on public.mencoes for each row execute function pg_temp.zzt_falha()';
  insert into public.oples (opl, status_geral, responsavel_comercial_pessoa_id) values ('ZZT9003.2612', 'Aguardando Inicio Producao', u2) returning id into d;
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = d;
  select count(*) into quantas from public.oples where id = d and status_geral = 'Aguardando Liberacao Comercial';
  if quantas = 1 and not exists (select 1 from public.mencoes where contexto_id = 'ZZT9003.2612') then ok := ok + 1; else falhas := falhas || ' | 8 a falha do aviso barrou a etapa'; end if;

  execute 'drop trigger zzt_falha on public.mencoes';
  -- 9. sem responsável ativo, avisa quem abriu
  insert into public.oples (opl, status_geral, criado_por_nome_pessoa_id) values ('ZZT9004.2612', 'Aguardando Inicio Producao', u2) returning id into d;
  update public.oples set criado_por_nome_pessoa_id = u2 where id = d;
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = d;
  select count(*) into quantas from public.mencoes where campo = 'liberar_fiscal' and contexto_id = 'ZZT9004.2612' and mencionado_id = u2::text;
  if quantas = 1 then ok := ok + 1; else falhas := falhas || ' | 9 quem abriu: ' || quantas; end if;

  -- 10. OP excluída e OP de garantia não avisam
  insert into public.oples (opl, status_geral, responsavel_comercial_pessoa_id, excluida_em) values ('ZZT9005.2612', 'Aguardando Inicio Producao', u2, now()) returning id into d;
  update public.oples set status_geral = 'Aguardando Liberacao Comercial' where id = d;
  insert into public.oples (opl, status_geral, responsavel_comercial_pessoa_id, tipo_projeto) values ('ZZT9006.2612', 'Aguardando Inicio Producao', u2, 'Garantia') returning id into d;
  update public.oples set status_geral = 'Faturado e Disponivel para Entrega' where id = d;
  select count(*) into quantas from public.mencoes where contexto_id in ('ZZT9005.2612', 'ZZT9006.2612');
  if quantas = 0 then ok := ok + 1; else falhas := falhas || ' | 10 excluída ou garantia avisou: ' || quantas; end if;

  raise exception 'TESTE AVISOS: % certas. Falhas:%', ok, coalesce(nullif(falhas, ''), ' nenhuma');
end
$teste$;
