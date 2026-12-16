-- Teste da coleta combinada e carga retirada (op_retiradas.sql, item 4.6, 15/12/2026). Roda com OPs e fretes ZZTESTE inventados, dentro de um bloco que termina em erro de propósito: o banco desfaz TUDO.
-- O resultado vem na mensagem ("TESTE RETIRADAS — N falha(s)"). Cada linha: ok ou << FALHA. Para ensaiar ANTES de aplicar, rode op_retiradas.sql e este arquivo juntos, na mesma chamada: o erro do fim desfaz também a tabela nova.
do $teste$
declare
  rel text := ''; falhas int := 0; admin_auth text;
  a uuid; b uuid; c uuid; fa uuid; fb uuid; fc uuid; fx uuid; rem uuid; remx uuid; r jsonb; r2 jsonb; n int; s text; rid uuid; rid2 uuid;

begin
  select auth_id::text into admin_auth from public.auth_usuarios where perfil = 'Admin' and coalesce(ativo, false) and auth_id is not null limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', admin_auth, 'role', 'authenticated')::text, true);

  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-RT-A', 'ZZTESTE', 'Aguardando Liberacao Comercial', 'envio_material', 'FOB', 'Adaptação') returning id into a;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto, numero_nf) values ('ZZTESTE-RT-B', 'ZZTESTE', 'Aguardando Liberacao Comercial', 'envio_material', 'CIF', 'Adaptação', '12345') returning id into b;
  insert into public.oples (opl, cliente_nome, status_geral, fluxo_entrega, frete_responsavel, tipo_projeto) values ('ZZTESTE-RT-C', 'ZZTESTE', 'Aguardando Liberacao Comercial', 'envio_material', 'CIF', 'Adaptação') returning id into c;
  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id) values ('ZZTESTE frete B', 'outbound', 'Em Trânsito', 'op_os', b) returning id into fb;
  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id) values ('ZZTESTE frete C cancelado', 'outbound', 'Cancelado', 'op_os', c) returning id into fc;
  insert into public.pcp_fretes (descricao, direcao, status, vinculo_tipo, vinculo_id) values ('ZZTESTE frete da OP C', 'outbound', 'Em Trânsito', 'op_os', c) returning id into fa;
  insert into public.op_remessas (opl_id, numero, unidades) values (a, 1, 1) returning id into rem;
  insert into public.op_remessas (opl_id, numero, unidades) values (b, 1, 1) returning id into remx;

  -- 1) abrir a retirada do FOB sem nada (é o "aguardando retirada")
  r := public.op_retirada_combinar(jsonb_build_object('opl_id', a));
  rid := (r->>'id')::uuid;
  rel := rel || format(E'1a abre a retirada do FOB sem dia nem quem: %s %s\n', r->>'opl', case when r->>'opl' = 'ZZTESTE-RT-A' and r->>'combinada_para' is null and r->>'retirada_em' is null and r->>'frete_id' is null then 'ok' else '<< FALHA' end);
  if not (r->>'opl' = 'ZZTESTE-RT-A' and r->>'combinada_para' is null and r->>'retirada_em' is null and r->>'frete_id' is null) then falhas := falhas + 1; end if;

  -- 2) combinar o dia, quem retira e os volumes na mesma linha (não cria outra)
  r := public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'combinada_para', (now() + interval '2 days')::text, 'quem_retira', ' Transportadora X ', 'volumes_embalados', 3));
  select count(*) into n from public.op_retiradas where opl_id = a and cancelada_em is null;
  rel := rel || format(E'2a combinar de novo muda a MESMA linha (%s linha): %s %s\n', n, r->>'quem_retira', case when n = 1 and (r->>'id')::uuid = rid and r->>'quem_retira' = 'Transportadora X' and (r->>'volumes_embalados')::int = 3 and r->>'combinada_para' is not null then 'ok' else '<< FALHA' end);
  if not (n = 1 and (r->>'id')::uuid = rid and r->>'quem_retira' = 'Transportadora X' and (r->>'volumes_embalados')::int = 3 and r->>'combinada_para' is not null) then falhas := falhas + 1; end if;
  r2 := public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'quem_retira', 'Outro Cliente'));
  rel := rel || format(E'2b chave que não veio não apaga o que já estava (o dia fica): %s\n', case when r2->>'quem_retira' = 'Outro Cliente' and r2->>'combinada_para' is not null and (r2->>'volumes_embalados')::int = 3 then 'ok' else '<< FALHA' end);
  if not (r2->>'quem_retira' = 'Outro Cliente' and r2->>'combinada_para' is not null and (r2->>'volumes_embalados')::int = 3) then falhas := falhas + 1; end if;
  r2 := public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'combinada_para', null));
  rel := rel || format(E'2c chave presente e vazia LIMPA o dia combinado: %s\n', case when r2->>'combinada_para' is null and r2->>'quem_retira' = 'Outro Cliente' then 'ok' else '<< FALHA' end);
  if not (r2->>'combinada_para' is null and r2->>'quem_retira' = 'Outro Cliente') then falhas := falhas + 1; end if;
  select jsonb_array_length(historico) into n from public.op_retiradas where id = rid;
  rel := rel || format(E'2d o histórico guarda cada mudança (%s entradas): %s\n', n, case when n = 4 then 'ok' else '<< FALHA' end);
  if n <> 4 then falhas := falhas + 1; end if;

  -- 3) recusas do combinar
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'combinada_para', (now() - interval '10 days')::text)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3a dia combinado de 10 dias atrás: %s %s\n', s, case when s = 'RT006' then 'ok' else '<< FALHA' end); if s <> 'RT006' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'combinada_para', (now() + interval '400 days')::text)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3b dia combinado daqui a 400 dias: %s %s\n', s, case when s = 'RT006' then 'ok' else '<< FALHA' end); if s <> 'RT006' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'combinada_para', 'amanhã cedo')); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3c dia que não é data: %s %s\n', s, case when s = 'RT005' then 'ok' else '<< FALHA' end); if s <> 'RT005' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'volumes_embalados', 0)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3d zero volumes: %s %s\n', s, case when s = 'RT014' then 'ok' else '<< FALHA' end); if s <> 'RT014' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'quem_retira', repeat('x', 121))); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3e nome de quem retira longo demais: %s %s\n', s, case when s = 'RT013' then 'ok' else '<< FALHA' end); if s <> 'RT013' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', gen_random_uuid())); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3f OP que não existe: %s %s\n', s, case when s = 'RT002' then 'ok' else '<< FALHA' end); if s <> 'RT002' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'frete_id', fb)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3g frete de OUTRA OP: %s %s\n', s, case when s = 'RT003' then 'ok' else '<< FALHA' end); if s <> 'RT003' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', c, 'frete_id', fc)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3h frete cancelado: %s %s\n', s, case when s = 'RT003' then 'ok' else '<< FALHA' end); if s <> 'RT003' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'remessa_id', remx)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3i remessa de OUTRA OP: %s %s\n', s, case when s = 'RT004' then 'ok' else '<< FALHA' end); if s <> 'RT004' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', 'não é uuid')); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'3j id que não é uuid: %s %s\n', s, case when s = 'RT001' then 'ok' else '<< FALHA' end); if s <> 'RT001' then falhas := falhas + 1; end if;

  -- 4) recusas do registrar
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'A')); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'4a nome de quem retirou com 1 letra: %s %s\n', s, case when s = 'RT011' then 'ok' else '<< FALHA' end); if s <> 'RT011' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'Motorista Zé', 'retirada_em', (now() + interval '1 day')::text)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'4b retirada no futuro: %s %s\n', s, case when s = 'RT009' then 'ok' else '<< FALHA' end); if s <> 'RT009' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'Motorista Zé', 'retirada_em', (now() - interval '61 days')::text)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'4c retirada de 61 dias atrás: %s %s\n', s, case when s = 'RT010' then 'ok' else '<< FALHA' end); if s <> 'RT010' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'Motorista Zé', 'volumes_conferidos', 0)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'4d zero volumes conferidos: %s %s\n', s, case when s = 'RT014' then 'ok' else '<< FALHA' end); if s <> 'RT014' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'Motorista Zé', 'observacao', repeat('y', 501))); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'4e observação longa demais: %s %s\n', s, case when s = 'RT015' then 'ok' else '<< FALHA' end); if s <> 'RT015' then falhas := falhas + 1; end if;
  select count(*) into n from public.op_retiradas where id = rid and retirada_em is not null;
  rel := rel || format(E'4f nenhuma recusa deixou a carga como retirada: %s %s\n', n, case when n = 0 then 'ok' else '<< FALHA' end); if n <> 0 then falhas := falhas + 1; end if;

  -- 5) registrar de verdade: OP sem nota e volumes que não batem geram avisos, mas a retirada vale
  r := public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirada_em', (now() - interval '1 hour')::text, 'retirou_nome', ' Motorista Zé ', 'volumes_conferidos', 2, 'observacao', 'saiu pela portaria'));
  select count(*) into n from public.op_retiradas where id = rid and retirada_em is not null and retirou_nome = 'Motorista Zé' and volumes_conferidos = 2;
  rel := rel || format(E'5a registra a retirada (nome sem espaços, volumes, observação): %s %s\n', n, case when n = 1 and (r->'retirada'->>'observacao') = 'saiu pela portaria' then 'ok' else '<< FALHA' end);
  if not (n = 1 and (r->'retirada'->>'observacao') = 'saiu pela portaria') then falhas := falhas + 1; end if;
  rel := rel || format(E'5b avisa "sem_nf" (a OP ZZTESTE-RT-A não tem nota) e "volumes_diferentes" (3 embalados, 2 conferidos): %s %s\n', r->>'avisos', case when jsonb_exists(r->'avisos', 'sem_nf') and jsonb_exists(r->'avisos', 'volumes_diferentes') then 'ok' else '<< FALHA' end);
  if not (jsonb_exists(r->'avisos', 'sem_nf') and jsonb_exists(r->'avisos', 'volumes_diferentes')) then falhas := falhas + 1; end if;
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'Outro')); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'5c registrar duas vezes: %s %s\n', s, case when s = 'RT007' then 'ok' else '<< FALHA' end); if s <> 'RT007' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'quem_retira', 'Depois')); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'5d combinar depois de retirada: %s %s\n', s, case when s = 'RT007' then 'ok' else '<< FALHA' end); if s <> 'RT007' then falhas := falhas + 1; end if;

  -- 6) CIF: registrar sem ninguém ter combinado cria a linha ligada ao frete; a OP com nota não avisa "sem_nf"; volumes iguais não avisam
  r := public.op_retirada_registrar(jsonb_build_object('opl_id', b, 'frete_id', fb, 'retirou_nome', 'Transportadora Y', 'volumes_conferidos', 1));
  select count(*) into n from public.op_retiradas where frete_id = fb and opl_id = b and cancelada_em is null and retirada_em is not null;
  rel := rel || format(E'6a registrar sem combinar cria a linha do frete (%s): %s\n', n, case when n = 1 and r->'avisos' = '[]'::jsonb then 'ok' else '<< FALHA' end);
  if not (n = 1 and r->'avisos' = '[]'::jsonb) then falhas := falhas + 1; end if;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', b, 'frete_id', fb)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'6b o frete já tem retirada registrada: %s %s\n', s, case when s = 'RT007' then 'ok' else '<< FALHA' end); if s <> 'RT007' then falhas := falhas + 1; end if;
  -- combinar a coleta de um frete e depois registrar pelo frete (acha a mesma linha)
  r := public.op_retirada_combinar(jsonb_build_object('opl_id', c, 'frete_id', fa, 'combinada_para', (now() + interval '1 day')::text, 'volumes_embalados', 2));
  rid2 := (r->>'id')::uuid;
  r2 := public.op_retirada_registrar(jsonb_build_object('opl_id', c, 'frete_id', fa, 'retirou_nome', 'Motorista Y', 'volumes_conferidos', 2));
  select count(*) into n from public.op_retiradas where frete_id = fa;
  rel := rel || format(E'6c combinar e registrar pelo frete usam a MESMA linha (%s linha): %s\n', n, case when n = 1 and (r2->'retirada'->>'id')::uuid = rid2 and r2->'avisos' = '["sem_nf"]'::jsonb then 'ok' else '<< FALHA' end);
  if not (n = 1 and (r2->'retirada'->>'id')::uuid = rid2 and r2->'avisos' = '["sem_nf"]'::jsonb) then falhas := falhas + 1; end if;
  -- FOB com remessa: cada remessa tem a sua retirada
  r := public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'remessa_id', rem));
  select count(*) into n from public.op_retiradas where opl_id = a and cancelada_em is null;
  rel := rel || format(E'6d FOB com remessa abre uma linha própria (agora %s linhas vivas da OP): %s\n', n, case when n = 2 and r->>'remessa_id' = rem::text then 'ok' else '<< FALHA' end);
  if not (n = 2 and r->>'remessa_id' = rem::text) then falhas := falhas + 1; end if;

  -- 7) cancelar
  begin perform public.op_retirada_cancelar(rid, 'x'); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'7a cancelar sem motivo: %s %s\n', s, case when s = 'RT012' then 'ok' else '<< FALHA' end); if s <> 'RT012' then falhas := falhas + 1; end if;
  r := public.op_retirada_cancelar(rid, 'registrei na linha errada');
  rel := rel || format(E'7b cancela com motivo (a linha fica, marcada): %s %s\n', r->>'cancelada_motivo', case when r->>'cancelada_em' is not null and r->>'cancelada_motivo' = 'registrei na linha errada' then 'ok' else '<< FALHA' end);
  if not (r->>'cancelada_em' is not null and r->>'cancelada_motivo' = 'registrei na linha errada') then falhas := falhas + 1; end if;
  begin perform public.op_retirada_cancelar(rid, 'de novo o mesmo'); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'7c cancelar duas vezes: %s %s\n', s, case when s = 'RT008' then 'ok' else '<< FALHA' end); if s <> 'RT008' then falhas := falhas + 1; end if;
  begin perform public.op_retirada_registrar(jsonb_build_object('id', rid, 'retirou_nome', 'Motorista Zé')); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'7d registrar numa linha cancelada: %s %s\n', s, case when s = 'RT008' then 'ok' else '<< FALHA' end); if s <> 'RT008' then falhas := falhas + 1; end if;
  r := public.op_retirada_combinar(jsonb_build_object('opl_id', a, 'quem_retira', 'Nova combinação'));
  select count(*) into n from public.op_retiradas where opl_id = a and frete_id is null and remessa_id is null and cancelada_em is null;
  rel := rel || format(E'7e depois de cancelar, uma linha nova da mesma OP pode nascer (%s viva): %s\n', n, case when n = 1 and (r->>'id')::uuid <> rid then 'ok' else '<< FALHA' end);
  if not (n = 1 and (r->>'id')::uuid <> rid) then falhas := falhas + 1; end if;

  -- 8) o banco guarda quem fez e o ID da pessoa
  select count(*) into n from public.op_retiradas where opl_id in (a, b, c) and criado_por is not null and atualizado_por is not null;
  rel := rel || format(E'8a quem criou e quem mexeu ficam gravados (%s linhas): %s\n', n, case when n = (select count(*) from public.op_retiradas where opl_id in (a, b, c)) then 'ok' else '<< FALHA' end);
  if n <> (select count(*) from public.op_retiradas where opl_id in (a, b, c)) then falhas := falhas + 1; end if;
  select count(*) into n from information_schema.columns where table_name = 'op_retiradas' and column_name in ('criado_por_pessoa_id', 'atualizado_por_pessoa_id', 'cancelada_por_pessoa_id');
  rel := rel || format(E'8b as pessoas da retirada ganharam o ID ao lado (%s de 3 colunas): %s\n', n, case when n = 3 then 'ok' else '<< FALHA' end);
  if n <> 3 then falhas := falhas + 1; end if;

  -- 9) a chave pública e a tabela
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated')::text, true);
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a)); s := 'passou';
  exception when others then s := sqlstate; end;
  rel := rel || format(E'9a quem não é do setor nem Admin não mexe: %s %s\n', s, case when s = 'RT000' then 'ok' else '<< FALHA' end); if s <> 'RT000' then falhas := falhas + 1; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', admin_auth, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin insert into public.op_retiradas (opl_id, opl) values (a, 'direto'); s := 'passou'; exception when others then s := sqlstate; end;
  rel := rel || format(E'9b quem entrou NÃO grava direto na tabela: %s %s\n', s, case when s = '42501' then 'ok' else '<< FALHA' end); if s <> '42501' then falhas := falhas + 1; end if;
  begin perform 1 from public.op_retiradas limit 1; s := 'leu'; exception when others then s := sqlstate; end;
  rel := rel || format(E'9c quem entrou LÊ a tabela: %s %s\n', s, case when s = 'leu' then 'ok' else '<< FALHA' end); if s <> 'leu' then falhas := falhas + 1; end if;
  reset role;
  set local role anon;
  begin perform public.op_retirada_combinar(jsonb_build_object('opl_id', a)); s := 'passou'; exception when others then s := sqlstate; end;
  rel := rel || format(E'9d a chave pública NÃO executa as funções: %s %s\n', s, case when s = '42501' then 'ok' else '<< FALHA' end); if s <> '42501' then falhas := falhas + 1; end if;
  begin perform 1 from public.op_retiradas limit 1; s := 'leu'; exception when others then s := sqlstate; end;
  rel := rel || format(E'9e a chave pública NÃO lê a tabela: %s %s\n', s, case when s = '42501' then 'ok' else '<< FALHA' end); if s <> '42501' then falhas := falhas + 1; end if;
  reset role;

  raise exception E'TESTE RETIRADAS — % falha(s)\n%', falhas, rel;
end
$teste$;
