-- Teste do que a revisão independente da F3 acrescentou (23/12/2026): a situação não anda para trás, o Admin encerra o pedido preso e o índice por referência.
-- Roda DEPOIS de emissor_emissao_f3.sql e da migração da revisão, e DESFAZ tudo no fim: o relatório vem na mensagem de erro "TESTE EMISSOR F3 REVISAO (desfeito)".
-- Não usa delete nem drop (o conector do Supabase pede confirmação a esses comandos): o teste é desfeito pelo próprio erro final.
do $teste$
declare
  r text := ''; ok int := 0; falha int := 0; n int; c text; j jsonb; id4 uuid; id5 uuid; v record;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  corpo constant jsonb := '{"natureza_operacao":"TESTE","items":[{"numero_item":1,"descricao":"ITEM INVENTADO","valor_bruto":10}]}'::jsonb;
begin
  select count(*) into n from pg_indexes where schemaname = 'public' and tablename = 'fiscal_emissoes' and indexname = 'fiscal_emissoes_ref_idx';
  if n = 1 then ok := ok + 1; r := r || E'OK    o índice por referência existe\n'; else falha := falha + 1; r := r || E'<< FALHA índice por referência: ' || n || E'\n'; end if;

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set perfil = 'Admin', abas_permitidas = '[]'::jsonb, ver_valores = true where id = zz;
  update public.emissor_empresas set emissao_teste = true where empresa = 'ACN';
  execute 'set local role authenticated';
  j := public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo));
  id4 := (j->>'id')::uuid;
  j := public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo));
  id5 := (j->>'id')::uuid;
  execute 'reset role';

  -- a situação não anda para trás
  perform public.fiscal_emissao_registrar(id4, jsonb_build_object('situacao', 'processando', 'etapa', 'envio', 'enviada', true, 'mensagem', 'Em processamento'));
  j := public.fiscal_emissao_registrar(id4, jsonb_build_object('situacao', 'pedida', 'etapa', 'envio', 'mensagem', 'Falha ao enviar (rede)'));
  select * into v from public.fiscal_emissoes where id = id4;
  if v.situacao = 'processando' and v.mensagem = 'Falha ao enviar (rede)' and v.enviada_em is not null then ok := ok + 1; r := r || E'OK    "processando" não volta a "pedida" (a frase nova é gravada e a hora do envio fica)\n'; else falha := falha + 1; r := r || E'<< FALHA situação andou para trás: ' || to_jsonb(v)::text || E'\n'; end if;
  select count(*) into n from public.fiscal_emissao_reservar_envios(10) x where x.id = id4;
  if n = 0 then ok := ok + 1; r := r || E'OK    a emissão que o aviso já pôs em "processando" não é reservada de novo para ENVIO\n'; else falha := falha + 1; r := r || E'<< FALHA reenviaria: ' || n || E'\n'; end if;

  -- encerrar
  execute 'set local role authenticated';
  begin perform public.fiscal_emissao_encerrar(id4, '  ab '); falha := falha + 1; r := r || E'<< FALHA aceitou motivo curto\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX031%' then ok := ok + 1; r := r || E'OK    motivo com menos de 5 letras é recusado (FX031)\n'; else falha := falha + 1; r := r || E'<< FALHA FX031: ' || c || E'\n'; end if; end;
  begin perform public.fiscal_emissao_encerrar(gen_random_uuid(), 'não existe mesmo'); falha := falha + 1; r := r || E'<< FALHA encerrou emissão que não existe\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX032%' then ok := ok + 1; r := r || E'OK    emissão que não existe é recusada (FX032)\n'; else falha := falha + 1; r := r || E'<< FALHA FX032: ' || c || E'\n'; end if; end;
  j := public.fiscal_emissao_encerrar(id4, 'Teste de encerrar o que ficou preso');
  execute 'reset role';
  select * into v from public.fiscal_emissoes where id = id4;
  if (j->>'mudou')::boolean and v.situacao = 'erro' and v.concluida_em is not null and v.mensagem like 'Encerrada à mão por %: Teste de encerrar o que ficou preso' and v.enviando_desde is null then ok := ok + 1; r := r || E'OK    o Admin encerra a emissão que espera: vira "erro", com quem e por quê, e sai da fila\n'; else falha := falha + 1; r := r || E'<< FALHA encerrar: ' || to_jsonb(v)::text || E'\n'; end if;
  execute 'set local role authenticated';
  begin perform public.fiscal_emissao_encerrar(id4, 'de novo, sem sentido'); falha := falha + 1; r := r || E'<< FALHA encerrou duas vezes\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX033%' then ok := ok + 1; r := r || E'OK    emissão que já terminou não se encerra de novo (FX033)\n'; else falha := falha + 1; r := r || E'<< FALHA FX033: ' || c || E'\n'; end if; end;
  execute 'reset role';
  update public.fiscal_emissoes set situacao = 'autorizada' where id = id5;
  execute 'set local role authenticated';
  begin perform public.fiscal_emissao_encerrar(id5, 'a autorizada não se encerra'); falha := falha + 1; r := r || E'<< FALHA encerrou uma autorizada\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX033%' then ok := ok + 1; r := r || E'OK    a autorizada não se encerra (FX033)\n'; else falha := falha + 1; r := r || E'<< FALHA FX033 autorizada: ' || c || E'\n'; end if; end;
  execute 'reset role';

  -- quem não é Admin e a chave pública
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["fiscal"]'::jsonb where id = zz;
  update public.fiscal_emissoes set situacao = 'pedida' where id = id5;
  execute 'set local role authenticated';
  begin perform public.fiscal_emissao_encerrar(id5, 'quem não é Admin não encerra'); falha := falha + 1; r := r || E'<< FALHA quem não é Admin encerrou\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX030%' then ok := ok + 1; r := r || E'OK    quem não é Admin não encerra (FX030)\n'; else falha := falha + 1; r := r || E'<< FALHA FX030: ' || c || E'\n'; end if; end;
  execute 'reset role';
  execute 'set local role anon';
  begin perform public.fiscal_emissao_encerrar(id5, 'a chave pública não encerra'); falha := falha + 1; r := r || E'<< FALHA a chave pública encerrou\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    a chave pública não encerra\n'; end;
  execute 'reset role';

  raise exception 'TESTE EMISSOR F3 REVISAO (desfeito): % OK, % FALHA%', ok, falha, E'\n' || r;
end
$teste$;
