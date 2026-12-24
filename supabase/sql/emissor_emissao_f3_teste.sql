-- Teste da F3 do emissor (o canal de emissão em TESTE). Roda DEPOIS da migração (emissor_emissao_f3.sql) e DESFAZ tudo no fim: o relatório vem na mensagem de erro
-- "TESTE EMISSOR F3 (desfeito)", com o total na frente. Só dados inventados e a conta de teste ZZTESTE (vira Admin dentro do teste e volta ao que era).
do $teste$
declare
  r text := ''; ok int := 0; falha int := 0; n int; c text; m text; j jsonb; id1 uuid; id2 uuid; id3 uuid; v record;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  corpo constant jsonb := '{"natureza_operacao":"TESTE","items":[{"numero_item":1,"descricao":"ITEM INVENTADO","valor_bruto":10}]}'::jsonb;
begin
  -- ── o ponto de partida
  select count(*) into n from public.emissor_empresas where emissao_teste;
  if n = 0 then ok := ok + 1; r := r || E'OK    nenhuma empresa nasce com a emissão de teste ligada\n'; else falha := falha + 1; r := r || E'<< FALHA empresa já ligada: ' || n || E'\n'; end if;
  begin insert into public.fiscal_emissoes (empresa, ambiente, ref) values ('ACN', 'producao', 'ACN-abcdefgh1234'); falha := falha + 1; r := r || E'<< FALHA a tabela aceitou o ambiente de PRODUÇÃO\n';
  exception when check_violation then ok := ok + 1; r := r || E'OK    a tabela só aceita o ambiente de teste (produção é recusada pelo banco)\n'; end;
  begin insert into public.fiscal_emissoes (empresa, ref) values ('ACN', 'curta'); falha := falha + 1; r := r || E'<< FALHA aceitou referência curta\n';
  exception when check_violation then ok := ok + 1; r := r || E'OK    referência curta ou com símbolo é recusada\n'; end;
  begin insert into public.fiscal_emissoes (empresa, ref, situacao) values ('ACN', 'ACN-abcdefgh1234', 'qualquer'); falha := falha + 1; r := r || E'<< FALHA aceitou situação inventada\n';
  exception when check_violation then ok := ok + 1; r := r || E'OK    situação inventada é recusada\n'; end;

  -- ── como Admin
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set perfil = 'Admin', abas_permitidas = '[]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';

  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo)); falha := falha + 1; r := r || E'<< FALHA pediu com a emissão desligada\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX003%' then ok := ok + 1; r := r || E'OK    com a emissão de teste desligada o pedido é recusado (FX003)\n'; else falha := falha + 1; r := r || E'<< FALHA FX003: ' || c || E'\n'; end if; end;

  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'emissao_teste', true));
  if (j->>'emissao_teste')::boolean and not (j->>'receber')::boolean then ok := ok + 1; r := r || E'OK    o Admin liga a emissão de teste (e isso não liga o recebimento)\n'; else falha := falha + 1; r := r || E'<< FALHA ligar a emissão: ' || j::text || E'\n'; end if;
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber', true));
  if (j->>'emissao_teste')::boolean then ok := ok + 1; r := r || E'OK    mudar outra chave não desliga a emissão de teste\n'; else falha := falha + 1; r := r || E'<< FALHA a emissão foi desligada: ' || j::text || E'\n'; end if;

  j := public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo, 'descricao', '  Teste da tubulação  '));
  id1 := (j->>'id')::uuid;
  if j->>'situacao' = 'pedida' and j->>'ref' ~ '^ACN-[0-9a-f]{32}$' and j->>'ambiente' = 'homologacao' and j->>'descricao' = 'Teste da tubulação' and j->>'pedida_por_id' = zz::text and not (j ? 'payload')
    then ok := ok + 1; r := r || E'OK    o pedido nasce "pedida", com a referência única, a descrição limpa, quem pediu e sem o corpo na resposta\n'; else falha := falha + 1; r := r || E'<< FALHA pedido: ' || j::text || E'\n'; end if;
  select count(*) into n from public.fiscal_emissoes_valores where emissao_id = id1 and payload = corpo;
  if n = 1 then ok := ok + 1; r := r || E'OK    o corpo da nota fica na tabela dos valores\n'; else falha := falha + 1; r := r || E'<< FALHA corpo guardado: ' || n || E'\n'; end if;

  for c in select unnest(array['null', '[]', '{}', '"texto"', '1']) loop
    begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', c::jsonb)); falha := falha + 1; r := r || E'<< FALHA aceitou o corpo ' || c || E'\n';
    exception when others then get stacked diagnostics m = message_text; if m like 'FX004%' then ok := ok + 1; r := r || E'OK    o corpo ' || c || E' é recusado (FX004)\n'; else falha := falha + 1; r := r || E'<< FALHA FX004 (' || c || '): ' || m || E'\n'; end if; end;
  end loop;
  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN')); falha := falha + 1; r := r || E'<< FALHA aceitou pedido sem corpo\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX004%' then ok := ok + 1; r := r || E'OK    pedido sem corpo é recusado (FX004)\n'; else falha := falha + 1; r := r || E'<< FALHA sem corpo: ' || c || E'\n'; end if; end;
  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', jsonb_build_object('x', repeat('a', 300001)))); falha := falha + 1; r := r || E'<< FALHA aceitou corpo gigante\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX005%' then ok := ok + 1; r := r || E'OK    corpo acima de 300 mil caracteres é recusado (FX005)\n'; else falha := falha + 1; r := r || E'<< FALHA FX005: ' || c || E'\n'; end if; end;
  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'NAOEXISTE', 'payload', corpo)); falha := falha + 1; r := r || E'<< FALHA aceitou empresa inexistente\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX002%' then ok := ok + 1; r := r || E'OK    empresa que não existe é recusada (FX002)\n'; else falha := falha + 1; r := r || E'<< FALHA FX002: ' || c || E'\n'; end if; end;

  -- ── o limite de 20 esperando
  execute 'reset role';
  insert into public.fiscal_emissoes (empresa, ref) select 'ACN', 'ACN-limite' || lpad(g::text, 6, '0') from generate_series(1, 19) g;
  execute 'set local role authenticated';
  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo)); falha := falha + 1; r := r || E'<< FALHA passou do limite de 20\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX006%' then ok := ok + 1; r := r || E'OK    com 20 esperando o pedido novo é recusado (FX006)\n'; else falha := falha + 1; r := r || E'<< FALHA FX006: ' || c || E'\n'; end if; end;
  execute 'reset role';
  -- as de enchimento passam a "erro" (final): saem da conta das esperando e da reserva, sem precisar apagar (o teste é desfeito no fim de qualquer jeito)
  update public.fiscal_emissoes set situacao = 'erro' where ref like 'ACN-limite%';

  -- ── a tubulação do servidor (como dono do banco: é o que a chave de serviço faz)
  select count(*) into n from public.fiscal_emissao_reservar_envios(10) x where x.id = id1 and x.ref = (select ref from public.fiscal_emissoes where id = id1) and x.tentativas_envio = 1 and x.payload::jsonb = corpo;
  if n = 1 then ok := ok + 1; r := r || E'OK    o servidor reserva o pedido para enviar, com o corpo e a primeira tentativa\n'; else falha := falha + 1; r := r || E'<< FALHA reservar: ' || n || E'\n'; end if;
  select count(*) into n from public.fiscal_emissao_reservar_envios(10);
  if n = 0 then ok := ok + 1; r := r || E'OK    uma segunda rodada ao mesmo tempo não pega o mesmo pedido\n'; else falha := falha + 1; r := r || E'<< FALHA reserva repetida: ' || n || E'\n'; end if;
  update public.fiscal_emissoes set enviando_desde = now() - interval '4 minutes' where id = id1;
  select count(*) into n from public.fiscal_emissao_reservar_envios(10) x where x.id = id1 and x.tentativas_envio = 2;
  if n = 1 then ok := ok + 1; r := r || E'OK    a reserva que caiu há mais de 3 minutos é refeita (segunda tentativa)\n'; else falha := falha + 1; r := r || E'<< FALHA reserva velha: ' || n || E'\n'; end if;
  update public.emissor_empresas set emissao_teste = false where empresa = 'ACN';
  update public.fiscal_emissoes set enviando_desde = null where id = id1;
  select count(*) into n from public.fiscal_emissao_reservar_envios(10);
  if n = 0 then ok := ok + 1; r := r || E'OK    empresa com a emissão desligada não tem pedido enviado\n'; else falha := falha + 1; r := r || E'<< FALHA enviou com a emissão desligada: ' || n || E'\n'; end if;
  update public.emissor_empresas set emissao_teste = true where empresa = 'ACN';

  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'processando', 'etapa', 'envio', 'enviada', true, 'mensagem', 'Em processamento'));
  select * into v from public.fiscal_emissoes where id = id1;
  if (j->>'mudou')::boolean and v.situacao = 'processando' and v.enviada_em is not null and v.enviando_desde is null and v.concluida_em is null and v.mensagem = 'Em processamento' and v.tentativas_consulta = 0
    then ok := ok + 1; r := r || E'OK    registrar o envio: processando, hora do envio, reserva solta e nenhuma consulta contada\n'; else falha := falha + 1; r := r || E'<< FALHA registrar envio: ' || to_jsonb(v)::text || E'\n'; end if;
  select count(*) into n from public.fiscal_emissao_reservar_consultas(10) x where x.id = id1;
  if n = 1 then ok := ok + 1; r := r || E'OK    a emissão processando entra na fila de consulta\n'; else falha := falha + 1; r := r || E'<< FALHA fila de consulta: ' || n || E'\n'; end if;
  select count(*) into n from public.fiscal_emissao_reservar_consultas(10);
  if n = 0 then ok := ok + 1; r := r || E'OK    uma segunda rodada não consulta a mesma emissão no mesmo minuto\n'; else falha := falha + 1; r := r || E'<< FALHA consulta repetida: ' || n || E'\n'; end if;
  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'processando', 'etapa', 'consulta', 'mensagem', 'Ainda processando'));
  select * into v from public.fiscal_emissoes where id = id1;
  if v.tentativas_consulta = 1 and v.situacao = 'processando' then ok := ok + 1; r := r || E'OK    cada consulta conta uma tentativa\n'; else falha := falha + 1; r := r || E'<< FALHA tentativas de consulta: ' || v.tentativas_consulta || E'\n'; end if;
  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'autorizada', 'etapa', 'consulta', 'numero', '123', 'serie', '1', 'chave', repeat('1', 44), 'protocolo', '999', 'codigo_status', '100', 'xml_caminho', '/xml/x.xml', 'danfe_caminho', '/danfe/x.pdf', 'mensagem', 'Autorizado o uso', 'resposta', jsonb_build_object('status', 'autorizado')));
  select * into v from public.fiscal_emissoes where id = id1;
  if (j->>'mudou')::boolean and v.situacao = 'autorizada' and v.numero = '123' and v.serie = '1' and v.chave = repeat('1', 44) and v.protocolo = '999' and v.xml_caminho = '/xml/x.xml' and v.danfe_caminho = '/danfe/x.pdf' and v.concluida_em is not null and v.tentativas_consulta = 2
    then ok := ok + 1; r := r || E'OK    autorizada: número, série, chave, protocolo, caminhos e hora da conclusão\n'; else falha := falha + 1; r := r || E'<< FALHA autorizada: ' || to_jsonb(v)::text || E'\n'; end if;
  select count(*) into n from public.fiscal_emissoes_valores where emissao_id = id1 and resposta = '{"status":"autorizado"}'::jsonb;
  if n = 1 then ok := ok + 1; r := r || E'OK    a resposta do emissor fica na tabela dos valores\n'; else falha := falha + 1; r := r || E'<< FALHA resposta guardada: ' || n || E'\n'; end if;
  select count(*) into n from public.fiscal_emissao_reservar_consultas(10);
  if n = 0 then ok := ok + 1; r := r || E'OK    a emissão autorizada sai da fila de consulta\n'; else falha := falha + 1; r := r || E'<< FALHA ainda consulta: ' || n || E'\n'; end if;
  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'processando', 'etapa', 'consulta', 'numero', '', 'mensagem', 'volta'));
  select * into v from public.fiscal_emissoes where id = id1;
  if not (j->>'mudou')::boolean and v.situacao = 'autorizada' and v.numero = '123' and v.mensagem = 'Autorizado o uso' then ok := ok + 1; r := r || E'OK    o que é final não volta para "processando" nem perde o que já tinha\n'; else falha := falha + 1; r := r || E'<< FALHA voltou atrás: ' || to_jsonb(v)::text || E'\n'; end if;
  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'rejeitada', 'mensagem', 'nada'));
  select * into v from public.fiscal_emissoes where id = id1;
  if not (j->>'mudou')::boolean and v.situacao = 'autorizada' then ok := ok + 1; r := r || E'OK    a autorizada não vira rejeitada\n'; else falha := falha + 1; r := r || E'<< FALHA autorizada virou rejeitada\n'; end if;
  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'cancelada', 'mensagem', 'Cancelada pelo emitente'));
  select * into v from public.fiscal_emissoes where id = id1;
  if (j->>'mudou')::boolean and v.situacao = 'cancelada' and v.numero = '123' then ok := ok + 1; r := r || E'OK    só a autorizada pode virar cancelada, e guarda o número\n'; else falha := falha + 1; r := r || E'<< FALHA cancelar: ' || to_jsonb(v)::text || E'\n'; end if;
  j := public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'autorizada'));
  if not (j->>'mudou')::boolean then ok := ok + 1; r := r || E'OK    a cancelada não volta a autorizada\n'; else falha := falha + 1; r := r || E'<< FALHA cancelada voltou\n'; end if;
  begin perform public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'qualquer')); falha := falha + 1; r := r || E'<< FALHA aceitou situação inventada\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX021%' then ok := ok + 1; r := r || E'OK    situação inventada é recusada (FX021)\n'; else falha := falha + 1; r := r || E'<< FALHA FX021: ' || c || E'\n'; end if; end;
  begin perform public.fiscal_emissao_registrar(gen_random_uuid(), jsonb_build_object('situacao', 'erro')); falha := falha + 1; r := r || E'<< FALHA registrou emissão que não existe\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX020%' then ok := ok + 1; r := r || E'OK    emissão que não existe é recusada (FX020)\n'; else falha := falha + 1; r := r || E'<< FALHA FX020: ' || c || E'\n'; end if; end;

  -- ── rejeitada no envio: não conta como enviada
  execute 'set local role authenticated';
  j := public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo));
  id2 := (j->>'id')::uuid;
  execute 'reset role';
  perform public.fiscal_emissao_registrar(id2, jsonb_build_object('situacao', 'rejeitada', 'etapa', 'envio', 'enviada', false, 'mensagem', 'Campo obrigatório ausente', 'codigo_status', 'requisicao_invalida'));
  select * into v from public.fiscal_emissoes where id = id2;
  if v.situacao = 'rejeitada' and v.enviada_em is null and v.concluida_em is not null and v.mensagem = 'Campo obrigatório ausente' and v.codigo_status = 'requisicao_invalida' then ok := ok + 1; r := r || E'OK    rejeitada no envio: motivo guardado e a hora de envio fica vazia (o emissor não recebeu a nota)\n'; else falha := falha + 1; r := r || E'<< FALHA rejeitada no envio: ' || to_jsonb(v)::text || E'\n'; end if;

  -- ── a tentativa de envio que a reserva gastou volta quando a falha não foi culpa do pedido (token recusado, limite, rodada cortada)
  execute 'set local role authenticated';
  j := public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo));
  id3 := (j->>'id')::uuid;
  execute 'reset role';
  select count(*) into n from public.fiscal_emissao_reservar_envios(10) x where x.id = id3 and x.tentativas_envio = 1;
  if n = 1 then ok := ok + 1; r := r || E'OK    a reserva gasta a tentativa de envio (1)\n'; else falha := falha + 1; r := r || E'<< FALHA reserva do pedido novo: ' || n || E'\n'; end if;
  perform public.fiscal_emissao_registrar(id3, jsonb_build_object('situacao', 'pedida', 'etapa', 'envio', 'devolver_tentativa', true, 'mensagem', 'O emissor recusou o token desta empresa'));
  select * into v from public.fiscal_emissoes where id = id3;
  if v.situacao = 'pedida' and v.tentativas_envio = 0 and v.enviada_em is null and v.tentativas_consulta = 0 and v.mensagem like 'O emissor recusou o token%' and v.enviando_desde is null then ok := ok + 1; r := r || E'OK    devolver_tentativa: a tentativa volta a zero, o pedido segue "pedida", com a frase, sem hora de envio e sem consulta contada\n'; else falha := falha + 1; r := r || E'<< FALHA devolver tentativa: ' || to_jsonb(v)::text || E'\n'; end if;
  perform public.fiscal_emissao_registrar(id3, jsonb_build_object('situacao', 'pedida', 'etapa', 'envio', 'devolver_tentativa', true));
  select * into v from public.fiscal_emissoes where id = id3;
  if v.tentativas_envio = 0 and v.mensagem like 'O emissor recusou o token%' then ok := ok + 1; r := r || E'OK    devolver de novo não passa de zero e, sem "mensagem" no registro, a frase de antes fica\n'; else falha := falha + 1; r := r || E'<< FALHA devolver duas vezes: ' || to_jsonb(v)::text || E'\n'; end if;
  perform public.fiscal_emissao_registrar(id3, jsonb_build_object('situacao', 'pedida', 'etapa', 'envio', 'mensagem', 'Falha ao enviar (rede)'));
  select * into v from public.fiscal_emissoes where id = id3;
  if v.tentativas_envio = 0 then ok := ok + 1; r := r || E'OK    registro sem devolver_tentativa não mexe na contagem\n'; else falha := falha + 1; r := r || E'<< FALHA contagem mudou sem pedido: ' || v.tentativas_envio || E'\n'; end if;

  -- ── o aviso do emissor
  select count(*) into n from public.fiscal_emissao_por_ref((select ref from public.fiscal_emissoes where id = id2)) x where x.id = id2 and x.situacao = 'rejeitada';
  if n = 1 then ok := ok + 1; r := r || E'OK    pela referência acha a emissão (o aviso do emissor)\n'; else falha := falha + 1; r := r || E'<< FALHA por referência: ' || n || E'\n'; end if;
  select count(*) into n from public.fiscal_emissao_por_ref('ACN-naoexiste00000000');
  if n = 0 then ok := ok + 1; r := r || E'OK    referência desconhecida não acha nada\n'; else falha := falha + 1; r := r || E'<< FALHA referência desconhecida: ' || n || E'\n'; end if;

  -- ── quem pode ler e o que ninguém pode
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["fiscal"]'::jsonb, ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_emissoes where ref not like 'ACN-limite%';
  if n = 3 then ok := ok + 1; r := r || E'OK    quem tem a aba Fiscal lê as emissões\n'; else falha := falha + 1; r := r || E'<< FALHA leitura do Fiscal: ' || n || E'\n'; end if;
  select count(*) into n from public.fiscal_emissoes_valores;
  if n = 0 then ok := ok + 1; r := r || E'OK    sem "Ver valores" o corpo e a resposta não aparecem\n'; else falha := falha + 1; r := r || E'<< FALHA valores sem permissão: ' || n || E'\n'; end if;
  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo)); falha := falha + 1; r := r || E'<< FALHA quem não é Admin pediu emissão\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FX001%' then ok := ok + 1; r := r || E'OK    quem não é Admin não pede emissão (FX001)\n'; else falha := falha + 1; r := r || E'<< FALHA FX001: ' || c || E'\n'; end if; end;
  if not public.fiscal_emissao_pode_emitir() then ok := ok + 1; r := r || E'OK    a pergunta "pode emitir?" diz não para quem não é Admin\n'; else falha := falha + 1; r := r || E'<< FALHA pode_emitir\n'; end if;
  begin update public.fiscal_emissoes set situacao = 'autorizada'; falha := falha + 1; r := r || E'<< FALHA alterou direto\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    ninguém altera a emissão direto na tabela\n'; end;
  begin perform public.fiscal_emissao_reservar_envios(5); falha := falha + 1; r := r || E'<< FALHA quem entrou executou a reserva do servidor\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    a reserva de envios é só do servidor\n'; end;
  begin perform public.fiscal_emissao_registrar(id1, jsonb_build_object('situacao', 'erro')); falha := falha + 1; r := r || E'<< FALHA quem entrou executou o registro do servidor\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    o registro da situação é só do servidor\n'; end;
  begin perform public.fiscal_emissao_por_ref('x'); falha := falha + 1; r := r || E'<< FALHA quem entrou executou a busca por referência\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    a busca por referência é só do servidor\n'; end;
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_emissoes_valores;
  if n = 3 then ok := ok + 1; r := r || E'OK    com "Ver valores" lê o corpo e a resposta\n'; else falha := falha + 1; r := r || E'<< FALHA valores com permissão: ' || n || E'\n'; end if;
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["rh"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_emissoes where ref not like 'ACN-limite%';
  if n = 0 then ok := ok + 1; r := r || E'OK    quem só tem a aba RH não vê as emissões\n'; else falha := falha + 1; r := r || E'<< FALHA RH viu: ' || n || E'\n'; end if;
  execute 'reset role';
  execute 'set local role anon';
  begin perform count(*) from public.fiscal_emissoes; falha := falha + 1; r := r || E'<< FALHA a chave pública leu as emissões\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    a chave pública não lê as emissões\n'; end;
  begin perform public.fiscal_emissao_pedir(jsonb_build_object('empresa', 'ACN', 'payload', corpo)); falha := falha + 1; r := r || E'<< FALHA a chave pública pediu emissão\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    a chave pública não pede emissão\n'; end;
  execute 'reset role';

  raise exception 'TESTE EMISSOR F3 (desfeito): % OK, % FALHA%', ok, falha, E'\n' || r;
end
$teste$;
