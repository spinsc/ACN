-- Teste de fiscal_ctes.sql (08/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CTE"). Roda como a conta de teste ZZTESTE e grava só fretes INVENTADOS.
-- A ZZTESTE não vê valores: o teste liga a marca por um instante (desfeito junto). Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  c1 constant text := '42261100000000000191570010000000011123456781';
  c2 constant text := '42261100000000000191570010000000021123456782';
  c3 constant text := '42261100000000000191570010000000031123456783';
  cnpj_acn text; cte jsonb; ev jsonb;
begin
  select regexp_replace(cnpj, '\D', '', 'g') into cnpj_acn from public.fiscal_emitentes where codigo = 'ACN';
  if cnpj_acn is null then raise exception 'ACN não está em fiscal_emitentes: o teste não tem como rodar'; end if;

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.fiscal_cte_guardar('[{"chave":"x"}]'::jsonb, '[]'::jsonb);
    r := r || '<< FALHA quem não vê valores guardou frete' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    quem não vê valores não guarda frete' || E'\n'; end;
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';

  cte := jsonb_build_object('chave', c1, 'emitente_cnpj', '00000000000191', 'emitente_nome', 'TRANSPORTADORA INVENTADA', 'emitente_uf', 'SC', 'modelo', '57', 'serie', '1', 'numero', '1',
    'emissao_dia', '2026-11-20', 'tp_cte', '0', 'natureza', 'TRANSPORTE', 'cfop', '5353', 'tomador_doc', cnpj_acn, 'tomador_nome', 'ACN', 'tomador_papel', 'destinatario',
    'remetente_doc', '05481897000136', 'remetente_nome', 'REMETENTE', 'destinatario_doc', cnpj_acn, 'destinatario_nome', 'ACN', 'origem', 'BIGUACU/SC', 'destino', 'PALHOCA/SC',
    'partes', jsonb_build_array('05481897000136', cnpj_acn), 'nfe_chaves', jsonb_build_array('42261105481897000136550010000000101123456789'), 'autorizada', null, 'cstat', '',
    'bloqueios', 0, 'alertas', 1, 'regras', '["C04"]'::jsonb, 'arquivo', 'a.xml', 'observacao', 'obs', 'valores', jsonb_build_object('valor_prestacao', '235.61', 'valor_icms', '40.05'), 'xml', '<x>cte1</x>');

  j := public.fiscal_cte_guardar(jsonb_build_array(cte,
        cte || jsonb_build_object('chave', c2, 'numero', '2', 'tomador_doc', '05481897000136'),
        cte || jsonb_build_object('chave', c3, 'numero', '3', 'tomador_doc', '05481897000136', 'partes', jsonb_build_array('05481897000136', '00000000000191'))), '[]'::jsonb);
  r := r || case when (j->>'novos')::int = 2 and jsonb_array_length(j->'recusados') = 1 and j->'recusados'->0->>'motivo' = 'nao_e_nosso' then 'OK    guarda 2 e recusa o que não tem nenhum CNPJ nosso' else '<< FALHA ' || j::text end || E'\n';
  select count(*) into n from public.fiscal_ctes where chave = c1 and empresa = 'ACN' and pago_por_nos and importado_por_id = zz and cardinality(nfe_chaves) = 1;
  r := r || case when n = 1 then 'OK    tomador nosso: empresa ACN, pago por nós, autor gravado, nota ligada' else '<< FALHA cabeçalho 1' end || E'\n';
  select count(*) into n from public.fiscal_ctes where chave = c2 and empresa = 'ACN' and not pago_por_nos;
  r := r || case when n = 1 then 'OK    tomador de fora e nosso CNPJ como parte: guardado como não pago por nós' else '<< FALHA cabeçalho 2' end || E'\n';
  select count(*) into n from public.fiscal_ctes_valores where chave = c1 and valor_prestacao = 235.61 and valor_icms = 40.05 and valor_receber is null;
  r := r || case when n = 1 then 'OK    dinheiro na tabela de valores, vazio continua vazio' else '<< FALHA valores' end || E'\n';
  select count(*) into n from public.fiscal_entradas_arquivos where ref = c1 and tipo = 'cte';
  r := r || case when n = 1 then 'OK    XML guardado como cte' else '<< FALHA xml' end || E'\n';

  j := public.fiscal_cte_guardar(jsonb_build_array(cte), '[]'::jsonb);
  r := r || case when (j->>'repetidos')::int = 1 and (j->>'novos')::int = 0 then 'OK    o mesmo frete não é regravado' else '<< FALHA ' || j::text end || E'\n';
  j := public.fiscal_cte_guardar(jsonb_build_array(cte || jsonb_build_object('autorizada', true, 'cstat', '100', 'alertas', 0, 'regras', '[]'::jsonb)), '[]'::jsonb);
  select count(*) into n from public.fiscal_ctes where chave = c1 and autorizada and cstat = '100' and alertas = 0;
  r := r || case when (j->>'atualizados')::int = 1 and n = 1 then 'OK    o que estava sem protocolo ganha o protocolo' else '<< FALHA ' || j::text end || E'\n';

  ev := jsonb_build_object('chave', c1, 'tp_evento', '110111', 'sequencia', '1', 'data_dia', '2026-11-21', 'texto', 'erro', 'cstat', '135', 'arquivo', 'e.xml', 'xml', '<x>ev</x>');
  j := public.fiscal_cte_guardar('[]'::jsonb, jsonb_build_array(ev, ev, ev || jsonb_build_object('chave', c3)));
  r := r || case when (j->>'eventos_novos')::int = 1 and (j->>'eventos_repetidos')::int = 1 and (j->>'eventos_sem_cte')::int = 1 then 'OK    evento: um novo, um repetido, um sem frete' else '<< FALHA ' || j::text end || E'\n';

  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_ctes_valores;
  r := r || case when n = 0 then 'OK    quem não vê valores não lê o dinheiro do frete' else '<< FALHA leu ' || n end || E'\n';
  select count(*) into n from public.fiscal_ctes where chave in (c1, c2);
  r := r || case when n = 2 then 'OK    mas lê o cabeçalho' else '<< FALHA leu ' || n end || E'\n';
  execute 'reset role';
  r := r || case when not has_function_privilege('anon', 'public.fiscal_cte_guardar(jsonb, jsonb)', 'execute') and not has_table_privilege('anon', 'public.fiscal_ctes', 'select') then 'OK    a chave pública não executa nem lê' else '<< FALHA anon' end || E'\n';

  raise exception E'TESTE CTE (tudo desfeito)\n%', r;
end
$teste$;
