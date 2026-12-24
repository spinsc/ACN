-- Teste dos ajustes da F1 do emissor (revisão de 23/12/2026). Roda DEPOIS de emissor_recebidas_ajustes.sql e DESFAZ tudo no fim ("TESTE EMISSOR AJUSTES (desfeito)"). Dados inventados.
do $teste$
declare
  r text := ''; ok int := 0; falha int := 0; n int; c text; v record;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  k1 constant text := '42261100000000000191550010000000011123456781';
  k2 constant text := '42261100000000000191550010000000021123456782';
  k3 constant text := '42261100000000000191550010000000031123456783';
  k4 constant text := '42261100000000000191550010000000041123456784';
  k5 constant text := '42261100000000000191550010000000051123456785';
  k6 constant text := '42261100000000000191550010000000061123456786';
  xml_ok constant text := '<nfeProc><NFe><infNFe Id="NFe42261100000000000191550010000000011123456781">' || repeat('x', 150) || '</infNFe></NFe></nfeProc>';
  base jsonb;
begin
  base := jsonb_build_object('empresa', 'ACN', 'versao', 5, 'situacao', 'autorizada', 'manifestacao', 'ciencia', 'emitente_nome', 'FORNECEDOR INVENTADO', 'emitente_documento', '99888777000166',
    'data_emissao', '2026-12-10T10:00:00-03:00', 'estado', 'recebida', 'bruto', jsonb_build_object('cnpj_destinatario', '00000000000191'));
  perform public.emissor_documentos_gravar('producao', jsonb_build_array(
    base || jsonb_build_object('chave', k1), base || jsonb_build_object('chave', k2), base || jsonb_build_object('chave', k3),
    base || jsonb_build_object('chave', k4, 'manifestacao', 'nenhuma'), base || jsonb_build_object('chave', k5, 'manifestacao', 'nenhuma'),
    base || jsonb_build_object('chave', k6, 'empresa', 'DETECH', 'manifestacao', 'nenhuma')));
  perform public.emissor_gravar_xml('ACN', 'producao', k1, xml_ok);
  perform public.emissor_gravar_xml('ACN', 'producao', k2, replace(xml_ok, 'Id="NFe42261100000000000191550010000000011123456781"', 'Id="NFe42261100000000000191550010000000021123456782"'));
  -- k3 fica sem XML; k4 e k5 sem ciência; k6 é da DETECH

  -- ── o índice
  select count(*) into n from pg_indexes where schemaname = 'public' and indexname = 'emissor_documentos_pendentes_idx';
  if n = 1 then ok := ok + 1; r := r || E'OK    o índice parcial da leitura da tela existe\n'; else falha := falha + 1; r := r || E'<< FALHA índice: ' || n || E'\n'; end if;

  -- ── marcar como trazidas só o que já está guardado
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set perfil = 'Almoxarifado', abas_permitidas = '["fiscal"]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';
  n := public.emissor_marcar_trazidas(array[k1, k2, k3]);
  if n = 0 then ok := ok + 1; r := r || E'OK    nota que ninguém guardou nas notas de entrada NÃO sai da fila, mesmo chamando a função direto\n'; else falha := falha + 1; r := r || E'<< FALHA marcou nota não guardada: ' || n || E'\n'; end if;
  execute 'reset role';
  insert into public.fiscal_entradas (chave, emitente_cnpj, numero, destinatario_doc, empresa) values (k1, '99888777000166', 1, '00000000000191', 'ACN');
  insert into public.fiscal_entradas (chave, emitente_cnpj, numero, destinatario_doc, empresa) values (k3, '99888777000166', 3, '00000000000191', 'ACN');
  execute 'set local role authenticated';
  n := public.emissor_marcar_trazidas(array[k1, k2, k3]);
  if n = 1 then ok := ok + 1; r := r || E'OK    só a nota guardada E com XML sai da fila (a guardada sem XML e a que ninguém guardou ficam)\n'; else falha := falha + 1; r := r || E'<< FALHA marcar: ' || n || E'\n'; end if;
  execute 'reset role';
  select count(*) into n from public.emissor_documentos where chave = k1 and trazida_em is not null and trazida_por_id = zz;
  if n = 1 then ok := ok + 1; r := r || E'OK    a trazida guarda quando e por quem\n'; else falha := falha + 1; r := r || E'<< FALHA trazida: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_documentos where chave in (k2, k3) and trazida_em is not null;
  if n = 0 then ok := ok + 1; r := r || E'OK    as outras continuam na fila\n'; else falha := falha + 1; r := r || E'<< FALHA marcou demais: ' || n || E'\n'; end if;

  -- ── reabrir as notas com tentativas esgotadas
  update public.emissor_documentos set ciencia_tentativas = 3, ciencia_erro = 'sem resposta' where chave = k4;
  update public.emissor_documentos set ciencia_definitiva = true, ciencia_tentativas = 1, ciencia_erro = 'recusada' where chave = k5;
  update public.emissor_documentos set ciencia_tentativas = 3 where chave = k6;
  update public.emissor_documentos set xml_tentativas = 24, xml_erro = 'rede' where chave = k3;
  update public.emissor_documentos set xml_tentativas = 5 where chave = k2;
  select count(*) into n from public.emissor_sem_ciencia('ACN', 'producao', 10) x where x in (k4, k5);
  if n = 0 then ok := ok + 1; r := r || E'OK    antes de reabrir as duas sem tentativas não entram na fila de ciência\n'; else falha := falha + 1; r := r || E'<< FALHA fila antes: ' || n || E'\n'; end if;
  execute 'set local role authenticated';
  begin perform public.emissor_reabrir('ACN'); falha := falha + 1; r := r || E'<< FALHA quem não é Admin reabriu\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FO050%' then ok := ok + 1; r := r || E'OK    quem não é Admin não reabre (FO050)\n'; else falha := falha + 1; r := r || E'<< FALHA FO050: ' || c || E'\n'; end if; end;
  execute 'reset role';
  update public.auth_usuarios set perfil = 'Admin', abas_permitidas = '[]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin perform public.emissor_reabrir('NAOEXISTE'); falha := falha + 1; r := r || E'<< FALHA reabriu empresa inexistente\n';
  exception when others then get stacked diagnostics c = message_text; if c like 'FO051%' then ok := ok + 1; r := r || E'OK    empresa que não existe é recusada (FO051)\n'; else falha := falha + 1; r := r || E'<< FALHA FO051: ' || c || E'\n'; end if; end;
  n := public.emissor_reabrir('ACN');
  execute 'reset role';
  if n = 3 then ok := ok + 1; r := r || E'OK    o Admin reabre 3 notas da ACN (ciência esgotada, ciência recusada e XML esgotado)\n'; else falha := falha + 1; r := r || E'<< FALHA reabrir: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_documentos where chave in (k4, k5) and ciencia_tentativas = 0 and not ciencia_definitiva and ciencia_erro is null;
  if n = 2 then ok := ok + 1; r := r || E'OK    as duas voltam com a ciência zerada e sem o erro antigo\n'; else falha := falha + 1; r := r || E'<< FALHA ciência zerada: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_documentos where chave = k3 and xml_tentativas = 0 and xml_erro is null;
  if n = 1 then ok := ok + 1; r := r || E'OK    a do XML esgotado volta com as tentativas zeradas\n'; else falha := falha + 1; r := r || E'<< FALHA XML zerado: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_documentos where chave = k2 and xml_tentativas = 5;
  if n = 1 then ok := ok + 1; r := r || E'OK    a que ainda tinha tentativas não é mexida\n'; else falha := falha + 1; r := r || E'<< FALHA mexeu na que tinha tentativas: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_documentos where chave = k6 and ciencia_tentativas = 3;
  if n = 1 then ok := ok + 1; r := r || E'OK    a nota de OUTRA empresa não é mexida\n'; else falha := falha + 1; r := r || E'<< FALHA mexeu na outra empresa: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_sem_ciencia('ACN', 'producao', 10) x where x in (k4, k5);
  if n = 2 then ok := ok + 1; r := r || E'OK    depois de reabrir as duas voltam à fila de ciência\n'; else falha := falha + 1; r := r || E'<< FALHA fila depois: ' || n || E'\n'; end if;
  select count(*) into n from public.emissor_sem_xml('ACN', 'producao', 10) x where x = k3;
  if n = 1 then ok := ok + 1; r := r || E'OK    e a do XML volta à fila do XML\n'; else falha := falha + 1; r := r || E'<< FALHA fila do XML depois: ' || n || E'\n'; end if;
  execute 'reset role';
  execute 'set local role anon';
  begin perform public.emissor_reabrir('ACN'); falha := falha + 1; r := r || E'<< FALHA a chave pública reabriu\n';
  exception when insufficient_privilege then ok := ok + 1; r := r || E'OK    a chave pública não reabre\n'; end;
  execute 'reset role';

  raise exception 'TESTE EMISSOR AJUSTES (desfeito): % OK, % FALHA%', ok, falha, E'\n' || r;
end
$teste$;
