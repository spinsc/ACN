-- Teste de emissor_recebidas_cte_nfse.sql (24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CTE NFSE"). Notas, chaves e pessoas INVENTADAS; usa a conta de teste.
-- Pode rodar SEM aplicar antes: cole `emissor_recebidas_cte_nfse.sql` na frente, no mesmo envio (a mensagem de erro do fim desfaz a mudança também). Qualquer "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int; m text; v bigint;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  nfe constant text := '42261100000000000191550010000000011123456791';
  cte constant text := '42261199888777000166570010000000021123456792';
  nfse constant text := '42119002123456780001990000000000000000000312612123';
  xml_cte constant text := '<cteProc><CTe><infCte Id="CTe42261199888777000166570010000000021123456792">' || repeat('x', 150) || '</infCte></CTe></cteProc>';
  base jsonb;
begin
  base := jsonb_build_object('empresa', 'ACN', 'versao', 5, 'situacao', 'autorizada', 'manifestacao', 'nenhuma', 'emitente_nome', 'INVENTADO',
    'emitente_documento', '99888777000166', 'data_emissao', '2026-12-10T10:00:00-03:00', 'estado', 'recebida', 'bruto', '{}'::jsonb);

  -- ── os três tipos ──
  n := public.emissor_documentos_gravar('producao', jsonb_build_array(
    base || jsonb_build_object('chave', nfe),
    base || jsonb_build_object('chave', cte, 'tipo', 'cte'),
    base || jsonb_build_object('chave', nfse, 'tipo', 'nfse')));
  r := r || (case when n = 3 then 'OK    grava NF-e, CT-e e NFS-e (chave de 50 dígitos)' else '<< FALHA gravação: ' || n end) || E'\n';
  select count(*) into n from public.emissor_documentos where (chave = nfe and tipo = 'nfe') or (chave = cte and tipo = 'cte') or (chave = nfse and tipo = 'nfse');
  r := r || (case when n = 3 then 'OK    cada linha guarda o seu tipo (sem tipo = NF-e, como antes)' else '<< FALHA tipos: ' || n end) || E'\n';
  begin perform public.emissor_documentos_gravar('producao', jsonb_build_array(base || jsonb_build_object('chave', nfse, 'tipo', 'cte'))); r := r || '<< FALHA CT-e com 50 dígitos' || E'\n';
  exception when sqlstate '23514' then r := r || 'OK    CT-e com 50 dígitos recusado' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('producao', jsonb_build_array(base || jsonb_build_object('chave', cte, 'tipo', 'nfse', 'versao', 99))); r := r || '<< FALHA NFS-e com 44 dígitos' || E'\n';
  exception when sqlstate '23514' then r := r || 'OK    NFS-e com 44 dígitos recusado' || E'\n'; end;
  begin perform public.emissor_documentos_gravar('producao', jsonb_build_array(base || jsonb_build_object('chave', cte, 'tipo', 'mdfe'))); r := r || '<< FALHA tipo inventado' || E'\n';
  exception when sqlstate '23514' then r := r || 'OK    tipo inventado recusado' || E'\n'; end;

  -- ── as filas ──
  select count(*) into n from public.emissor_sem_ciencia('ACN', 'producao', 50) x where x in (cte, nfse);
  r := r || (case when n = 0 then 'OK    frete e serviço não entram na fila de ciência' else '<< FALHA ciência em frete/serviço: ' || n end) || E'\n';
  r := r || (case when exists (select 1 from public.emissor_sem_ciencia('ACN', 'producao', 500) x where x = nfe) then 'OK    a NF-e segue na fila de ciência' else '<< FALHA NF-e saiu da ciência' end) || E'\n';
  update public.emissor_documentos set manifestacao = 'ciencia' where chave in (nfe, cte);
  select count(*) into n from public.emissor_sem_xml('ACN', 'producao', 500) x where x in (cte, nfse);
  r := r || (case when n = 0 then 'OK    a fila de XML da NF-e não pega frete nem serviço' else '<< FALHA fila da NF-e: ' || n end) || E'\n';
  update public.emissor_documentos set manifestacao = 'nenhuma' where chave = cte;
  r := r || (case when array(select public.emissor_sem_xml_tipo('ACN', 'producao', 'cte', 500)) @> array[cte] and not (array(select public.emissor_sem_xml_tipo('ACN', 'producao', 'cte', 500)) && array[nfe, nfse])
                  then 'OK    a fila do frete traz o frete sem ciência, e só ele' else '<< FALHA fila do frete' end) || E'\n';
  r := r || (case when array(select public.emissor_sem_xml_tipo('ACN', 'producao', 'nfse', 500)) @> array[nfse] then 'OK    a fila do serviço traz o serviço' else '<< FALHA fila do serviço' end) || E'\n';
  select count(*) into n from public.emissor_sem_xml_tipo('ACN', 'producao', 'nfe', 500);
  r := r || (case when n = 0 then 'OK    a fila nova não serve NF-e (ela tem a dela, com ciência)' else '<< FALHA fila nova serviu NF-e: ' || n end) || E'\n';

  -- ── os cursores ──
  update public.emissor_empresas set ambiente = 'producao', versao_cte = 0, versao_nfse = 0 where empresa = 'ACN';
  v := public.emissor_versao_avancar_tipo('ACN', 'producao', 'cte', 40);
  v := public.emissor_versao_avancar_tipo('ACN', 'producao', 'cte', 12);
  r := r || (case when v = 40 then 'OK    o cursor do frete só sobe' else '<< FALHA cursor do frete: ' || v end) || E'\n';
  v := public.emissor_versao_avancar_tipo('ACN', 'producao', 'nfse', 9);
  select count(*) into n from public.emissor_empresas where empresa = 'ACN' and versao_cte = 40 and versao_nfse = 9;
  r := r || (case when n = 1 then 'OK    o do serviço é separado' else '<< FALHA cursores: ' || n end) || E'\n';
  begin perform public.emissor_versao_avancar_tipo('ACN', 'producao', 'nfe', 1); r := r || '<< FALHA aceitou NF-e no cursor novo' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO011%' then 'OK    NF-e não usa o cursor novo (FO011)' else '<< FALHA FO011: ' || m end) || E'\n'; end;
  begin perform public.emissor_versao_avancar_tipo('ACN', 'homologacao', 'cte', 99); r := r || '<< FALHA avançou no ambiente errado' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when m like 'FO010%' then 'OK    ambiente trocado no meio da rodada para a gravação (FO010)' else '<< FALHA FO010: ' || m end) || E'\n'; end;

  -- ── o XML e a marcação de trazida ──
  perform public.emissor_gravar_xml('ACN', 'producao', cte, xml_cte);
  perform public.emissor_gravar_xml('ACN', 'producao', nfse, '<NFSe><infNFSe Id="NFS' || nfse || '">' || repeat('y', 150) || '</infNFSe></NFSe>');
  r := r || 'OK    o XML de frete e de serviço é guardado' || E'\n';
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = true, abas_permitidas = '["fiscal"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  n := public.emissor_marcar_trazidas(array[cte, nfse]);
  r := r || (case when n = 0 then 'OK    frete e serviço que não estão guardados não saem da espera' else '<< FALHA marcou sem guardar: ' || n end) || E'\n';
  execute 'reset role';
  insert into public.fiscal_ctes (chave, emitente_cnpj, numero, empresa) values (cte, '99888777000166', 2, 'ACN');
  insert into public.fiscal_servicos (chave, numero, empresa, prestador_doc, prestador_nome) values (nfse, 3, 'ACN', '11222333000144', 'INVENTADO');
  execute 'set local role authenticated';
  n := public.emissor_marcar_trazidas(array[cte, nfse]);
  r := r || (case when n = 2 then 'OK    depois de guardados (frete e nota de serviço), saem da espera' else '<< FALHA marcar guardados: ' || n end) || E'\n';

  -- ── quem vê a nota de serviço na espera ──
  select count(*) into n from public.emissor_documentos where chave = nfse; select count(*) into v from public.emissor_documentos_xml x join public.emissor_documentos d on d.id = x.documento_id where d.chave = nfse;
  r := r || (case when n = 1 and v = 1 then 'OK    o Fiscal vê a nota de serviço e o XML' else '<< FALHA Fiscal: ' || n || ' / ' || v end) || E'\n';
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.emissor_documentos where chave = nfse;
  r := r || (case when n = 0 then 'OK    o Compras NÃO vê a nota de serviço' else '<< FALHA Compras viu serviço: ' || n end) || E'\n';
  select count(*) into n from public.emissor_documentos where chave in (nfe, cte);
  r := r || (case when n = 2 then 'OK    o Compras segue vendo NF-e e frete' else '<< FALHA Compras: ' || n end) || E'\n';
  select count(*) into n from public.emissor_documentos_xml x where not exists (select 1 from public.emissor_documentos d where d.id = x.documento_id);
  r := r || (case when n = 0 then 'OK    o XML do serviço também some para o Compras' else '<< FALHA XML de serviço visível: ' || n end) || E'\n';
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.emissor_documentos where chave = nfse;
  r := r || (case when n = 1 then 'OK    o Financeiro vê a nota de serviço' else '<< FALHA Financeiro: ' || n end) || E'\n';
  begin perform public.emissor_versao_avancar_tipo('ACN', 'producao', 'cte', 1); r := r || '<< FALHA quem entrou avançou o cursor' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    o cursor é só do servidor' || E'\n'; end;
  begin perform public.emissor_sem_xml_tipo('ACN', 'producao', 'cte', 1); r := r || '<< FALHA quem entrou leu a fila do servidor' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    a fila nova é só do servidor' || E'\n'; end;

  -- ── o Admin liga e desliga cada tipo; trocar o ambiente zera os três ──
  execute 'reset role';
  update public.auth_usuarios set perfil = 'Admin', abas_permitidas = '[]'::jsonb where id = zz;
  execute 'set local role authenticated';
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'receber_cte', false));
  r := r || (case when not (j->>'receber_cte')::boolean and (j->>'receber_nfse')::boolean and (j->>'versao_cte')::bigint = 40 then 'OK    o Admin desliga só o frete' else '<< FALHA desligar frete: ' || j::text end) || E'\n';
  j := public.emissor_empresa_gravar(jsonb_build_object('empresa', 'ACN', 'ambiente', 'homologacao', 'atualizado_em', j->>'atualizado_em'));
  r := r || (case when (j->>'versao_cte')::bigint = 0 and (j->>'versao_nfse')::bigint = 0 and (j->>'versao_lida')::bigint = 0 then 'OK    trocar o ambiente zera os três cursores' else '<< FALHA zerar: ' || j::text end) || E'\n';
  r := r || (case when j ? 'emissao_teste' and j ? 'certificado_valido_ate' then 'OK    a configuração segue com a emissão de teste e o certificado' else '<< FALHA perdeu campo' end) || E'\n';

  raise exception 'TESTE CTE NFSE (desfeito):%', E'\n' || r;
end
$teste$;
