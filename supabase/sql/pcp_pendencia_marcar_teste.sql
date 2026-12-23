-- Conferências de op_pendencia_marcar (0.6), com OPs ZZTESTE. Termina em erro de propósito: o banco desfaz tudo; o resultado vem na mensagem.
-- Rodar DEPOIS de pcp_pendencia_marcar.sql (ou colado junto, para o ensaio antes de aplicar).
-- A prova do defeito que a função conserta: duas pessoas marcam pendências DIFERENTES da mesma OP, cada uma com a cópia velha que leu; as duas marcas precisam ficar.
do $$
declare
  ok int := 0; rel text := ''; falhas int := 0;
  logado text; r jsonb; o record; op1 uuid; op2 uuid; op3 uuid; op4 uuid;
begin
  select auth_id::text into logado from public.auth_usuarios where coalesce(ativo, false) and perfil <> 'Admin' and auth_id is not null limit 1;
  if logado is null then raise exception 'CONFERÊNCIA: faltou um usuário para o teste'; end if;

  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PM-1', 'Adaptação', 'Aguardando Almox') returning id into op1;
  insert into public.oples (opl, tipo_projeto, status_geral, pendencias_kit) values ('ZZTESTE-PM-2', 'Adaptação', 'Aguardando Almox',
    '{"p-velha": {"recebido": {"por": "Ana", "em": "2026-12-01T10:00:00.000Z"}}}') returning id into op2;
  insert into public.oples (opl, tipo_projeto, status_geral, pendencias_kit) values ('ZZTESTE-PM-3', 'Adaptação', 'Aguardando Almox', '[]') returning id into op3;
  insert into public.oples (opl, tipo_projeto, status_geral, excluida_em) values ('ZZTESTE-PM-4', 'Adaptação', 'Cancelado', now()) returning id into op4;

  -- 1) sem entrar no sistema não
  perform set_config('request.jwt.claims', '{}', true);
  begin perform public.op_pendencia_marcar(op1, 'p1', 'recebido', 'Bia'); falhas := falhas + 1; rel := rel || ' 1-sem-login-passou';
  exception when others then if sqlstate = 'PM000' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 1=' || sqlstate || ':' || sqlerrm; end if; end;

  perform set_config('request.jwt.claims', json_build_object('sub', logado, 'role', 'authenticated')::text, true);
  -- 2) etapa desconhecida, pendência em branco, OP que não existe, OP excluída
  begin perform public.op_pendencia_marcar(op1, 'p1', 'outra', 'Bia'); falhas := falhas + 1; rel := rel || ' 2a';
  exception when others then if sqlstate = 'PM001' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 2a=' || sqlstate; end if; end;
  begin perform public.op_pendencia_marcar(op1, '   ', 'recebido', 'Bia'); falhas := falhas + 1; rel := rel || ' 2b';
  exception when others then if sqlstate = 'PM002' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 2b=' || sqlstate; end if; end;
  begin perform public.op_pendencia_marcar('00000000-0000-0000-0000-000000000000', 'p1', 'recebido', 'Bia'); falhas := falhas + 1; rel := rel || ' 2c';
  exception when others then if sqlstate = 'PM003' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 2c=' || sqlstate; end if; end;
  begin perform public.op_pendencia_marcar(op4, 'p1', 'recebido', 'Bia'); falhas := falhas + 1; rel := rel || ' 2d';
  exception when others then if sqlstate = 'PM003' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 2d=' || sqlstate; end if; end;

  -- 3) marca numa OP sem nada ainda: o formato é o de sempre
  r := public.op_pendencia_marcar(op1, 'p1', 'recebido', 'Bia');
  select * into o from public.oples where id = op1;
  if (r ->> 'ok')::boolean and not (r ->> 'ja_marcada')::boolean and o.pendencias_kit -> 'p1' -> 'recebido' ->> 'por' = 'Bia'
     and (o.pendencias_kit -> 'p1' -> 'recebido' ->> 'em') ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$' and r -> 'pendencias_kit' = o.pendencias_kit then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 3=' || r::text || o.pendencias_kit::text; end if;

  -- 4) o defeito do 0.6: outra pessoa marca OUTRA pendência (a tela dela tinha a cópia velha, sem a marca do passo 3); as duas ficam
  r := public.op_pendencia_marcar(op1, 'p2', 'liberado', 'Caio');
  select * into o from public.oples where id = op1;
  if o.pendencias_kit -> 'p1' -> 'recebido' ->> 'por' = 'Bia' and o.pendencias_kit -> 'p2' -> 'liberado' ->> 'por' = 'Caio' then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 4=' || o.pendencias_kit::text; end if;

  -- 5) a outra etapa da MESMA pendência junta no mesmo registro, sem apagar a primeira
  r := public.op_pendencia_marcar(op1, 'p1', 'liberado', 'Caio');
  select * into o from public.oples where id = op1;
  if o.pendencias_kit -> 'p1' -> 'recebido' ->> 'por' = 'Bia' and o.pendencias_kit -> 'p1' -> 'liberado' ->> 'por' = 'Caio' then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 5=' || o.pendencias_kit::text; end if;

  -- 6) a etapa que já estava marcada NÃO é regravada: continua valendo quem marcou primeiro, e a função avisa
  r := public.op_pendencia_marcar(op1, 'p1', 'recebido', 'Dani');
  select * into o from public.oples where id = op1;
  if (r ->> 'ja_marcada')::boolean and r -> 'marca' ->> 'por' = 'Bia' and o.pendencias_kit -> 'p1' -> 'recebido' ->> 'por' = 'Bia' then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 6=' || r::text; end if;

  -- 7) a OP que já tinha uma pendência marcada por outra pessoa a conserva
  r := public.op_pendencia_marcar(op2, 'p-nova', 'recebido', 'Eli');
  select * into o from public.oples where id = op2;
  if o.pendencias_kit -> 'p-velha' -> 'recebido' ->> 'por' = 'Ana' and o.pendencias_kit -> 'p-nova' -> 'recebido' ->> 'por' = 'Eli' then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 7=' || o.pendencias_kit::text; end if;

  -- 8) coluna que não é objeto (lista vazia, de antes) vira objeto sem erro
  r := public.op_pendencia_marcar(op3, 'p1', 'recebido', 'Fabi');
  select * into o from public.oples where id = op3;
  if jsonb_typeof(o.pendencias_kit) = 'object' and o.pendencias_kit -> 'p1' -> 'recebido' ->> 'por' = 'Fabi' then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 8=' || o.pendencias_kit::text; end if;

  -- 9) sem nome vindo da tela: usa o da pessoa que entrou (nunca fica vazio)
  r := public.op_pendencia_marcar(op1, 'p3', 'recebido', '  ');
  select * into o from public.oples where id = op1;
  if btrim(coalesce(o.pendencias_kit -> 'p3' -> 'recebido' ->> 'por', '')) <> '' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 9=' || o.pendencias_kit::text; end if;

  -- 10) a chave da pendência pode ter caracteres estranhos (uuid, texto com ponto)
  r := public.op_pendencia_marcar(op1, 'a.b-c d', 'recebido', 'Gil');
  select * into o from public.oples where id = op1;
  if o.pendencias_kit -> 'a.b-c d' -> 'recebido' ->> 'por' = 'Gil' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 10=' || o.pendencias_kit::text; end if;

  raise exception 'ENSAIO op_pendencia_marcar: % certas, % falhas.%', ok, falhas, rel;
end
$$;
