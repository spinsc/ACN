-- Teste de fiscal_veiculos_remessa.sql (16/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE VEICULOS"; o total vem na frente).
-- Roda como a conta de teste ZZTESTE com notas INVENTADAS. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int; v_id uuid; v_id2 uuid; v_op uuid; v_chassi_op text; abas_antes jsonb; total int; falhas int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  chassi_t constant text := '9BWZZZ377VT004251';
  k_rem constant text := '99999999999999999999999999999999999999999911';
  k_ret constant text := '99999999999999999999999999999999999999999912';
  v_cnpj text;
begin
  select regexp_replace(coalesce(cnpj, ''), '[^0-9]', '', 'g') into v_cnpj from public.fiscal_emitentes where codigo = 'ACN';
  select id, upper(regexp_replace(chassi, '[^A-Za-z0-9]', '', 'g')) into v_op, v_chassi_op from public.oples
   where excluida_em is null and upper(regexp_replace(coalesce(chassi, ''), '[^A-Za-z0-9]', '', 'g')) ~ '^[A-HJ-NPR-Z0-9]{17}$' limit 1;

  -- a remessa que "chegou" (entrada) e o retorno que "emitimos" (arquivo de notas emitidas)
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, emissao_dia, destinatario_doc, empresa) values (k_rem, '00000000000191', 'CONCESSIONARIA ZZTESTE', 77, date '2026-11-10', '00000000000191', 'ACN');
  insert into public.fiscal_entradas_itens (chave, n, cfop) values (k_rem, 1, '5901');
  insert into public.fiscal_entradas_veiculos (chave, chassi) values (k_rem, v_chassi_op);
  insert into public.fiscal_notas (chave, emitente_cnpj, numero, emissao_dia, autorizada) values (k_ret, v_cnpj, 500, date '2026-12-01', true);
  insert into public.fiscal_arquivos (ref, tipo, xml, tamanho) values (k_ret, 'nota',
    '<ide><NFref><refNFe>' || k_rem || '</refNFe></NFref></ide><det><prod><CFOP>5902</CFOP></prod><infAdProd>CHASSI: ' || v_chassi_op || '</infAdProd></det>', 100);
  select count(*) into n from public.fiscal_notas_retornos where chave = k_ret and chassis = array[v_chassi_op] and refs = array[k_rem] and cfops = array['5902'];
  r := r || case when n = 1 then 'OK    o retorno emitido guarda chassi, chave citada e CFOP' else '<< FALHA retorno emitido ' || n end || E'\n';

  select abas_permitidas into abas_antes from public.auth_usuarios where id = zz;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);

  -- quem não é do Fiscal nem do Financeiro (o Comercial anexa na OP)
  update public.auth_usuarios set abas_permitidas = '["crm"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.fiscal_veiculos_ler(null);
    r := r || '<< FALHA leu o controle inteiro sem a aba' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    sem a aba não se lê o controle inteiro' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', chassi_t, 'empresa', 'ACN', 'numero', '1', 'dia', '2026-12-01'));
    r := r || '<< FALHA registrou retorno sem a aba' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    retorno é do Fiscal e do Financeiro' || E'\n'; end;
  j := public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'remessa', 'chassi', lower(chassi_t), 'empresa', 'ACN', 'numero', '321', 'emitente_cnpj', '00.000.000/0001-91', 'op_id', v_op, 'natureza', 'industrializacao', 'arquivo', 'privado:opl-anexos/zz/nota.xml'));
  v_id := (j->>'id')::uuid;
  r := r || case when v_id is not null and not (j->>'ja_existia')::boolean then 'OK    o Comercial anexa a remessa na OP' else '<< FALHA anexar ' || j::text end || E'\n';
  j := public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'remessa', 'chassi', chassi_t, 'empresa', 'ACN', 'numero', '321', 'emitente_cnpj', '00000000000191'));
  r := r || case when (j->>'ja_existia')::boolean and (j->>'id')::uuid = v_id then 'OK    anexar de novo não duplica' else '<< FALHA repetido ' || j::text end || E'\n';
  begin
    insert into public.fiscal_veiculo_registros (tipo, chassi, empresa, numero) values ('remessa', chassi_t, 'ACN', '9');
    r := r || '<< FALHA gravou direto na tabela' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    direto na tabela não grava' || E'\n'; end;
  select count(*) into n from public.fiscal_veiculo_registros;
  r := r || case when n = 0 then 'OK    sem a aba não lê a tabela' else '<< FALHA leu a tabela ' || n end || E'\n';
  j := public.fiscal_veiculos_ler(v_op);
  r := r || case when jsonb_array_length(j->'ops') = 1
      and exists (select 1 from jsonb_array_elements(j->'entradas') x where x->>'chave' = k_rem)
      and not exists (select 1 from jsonb_array_elements(j->'entradas') x where x->>'chassi' <> v_chassi_op and not exists (select 1 from public.fiscal_veiculo_registros g where g.op_id = v_op and g.chassi = x->>'chassi'))
      and exists (select 1 from jsonb_array_elements(j->'emitidas') x where x->>'chave' = k_ret)
      and exists (select 1 from jsonb_array_elements(j->'registros') x where x->>'id' = v_id::text)
    then 'OK    pela OP: a remessa, o retorno e o anexo só dela' else '<< FALHA ler pela OP (entradas ' || jsonb_array_length(j->'entradas') || ', emitidas ' || jsonb_array_length(j->'emitidas') || ')' end || E'\n';
  begin
    perform public.fiscal_veiculo_cancelar(v_id, 'x');
    r := r || '<< FALHA cancelou sem motivo' || E'\n';
  exception when sqlstate 'VR007' then r := r || 'OK    cancelar pede motivo' || E'\n'; end;
  perform public.fiscal_veiculo_cancelar(v_id, 'anexei a nota errada');
  r := r || 'OK    quem anexou tira o próprio anexo' || E'\n';
  execute 'reset role';

  -- o Financeiro
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  j := public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', chassi_t, 'empresa', 'ACN', 'numero', '600', 'dia', '2026-12-02'));
  v_id2 := (j->>'id')::uuid;
  r := r || case when v_id2 is not null then 'OK    o Financeiro registra o retorno à mão' else '<< FALHA retorno manual' end || E'\n';
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', chassi_t, 'empresa', 'ACN', 'numero', '601', 'dia', '2026-12-02'));
    r := r || '<< FALHA dois retornos para o mesmo veículo' || E'\n';
  exception when sqlstate 'VR008' then r := r || 'OK    um retorno valendo por veículo e remessa' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', chassi_t, 'remessa_chave', k_rem, 'empresa', 'ACN', 'numero', '602', 'dia', (now() + interval '3 day')::date));
    r := r || '<< FALHA retorno no futuro' || E'\n';
  exception when sqlstate 'VR006' then r := r || 'OK    retorno no futuro é recusado' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', chassi_t, 'remessa_chave', k_rem, 'numero', '602', 'dia', '2026-12-02'));
    r := r || '<< FALHA retorno sem empresa' || E'\n';
  exception when sqlstate 'VR004' then r := r || 'OK    sem empresa não grava' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', '123', 'empresa', 'ACN', 'numero', '602', 'dia', '2026-12-02'));
    r := r || '<< FALHA chassi curto' || E'\n';
  exception when sqlstate 'VR003' then r := r || 'OK    chassi curto é recusado' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'retorno', 'chassi', chassi_t, 'remessa_chave', k_rem, 'empresa', 'ACN', 'dia', '2026-12-02'));
    r := r || '<< FALHA retorno sem número' || E'\n';
  exception when sqlstate 'VR005' then r := r || 'OK    sem número não grava' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'vinculo_op', 'chassi', chassi_t, 'op_id', gen_random_uuid()));
    r := r || '<< FALHA ligou a OP que não existe' || E'\n';
  exception when sqlstate 'VR002' then r := r || 'OK    OP que não existe é recusada' || E'\n'; end;
  begin
    perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'sem_remessa', 'op_id', v_op, 'motivo', 'sim'));
    r := r || '<< FALHA "não veio nota" sem motivo' || E'\n';
  exception when sqlstate 'VR007' then r := r || 'OK    "não veio nota" pede motivo' || E'\n'; end;
  perform public.fiscal_veiculo_registrar(jsonb_build_object('tipo', 'sem_remessa', 'op_id', v_op, 'motivo', 'a concessionaria nao enviou'));
  j := public.fiscal_veiculos_ler(null);
  r := r || case when exists (select 1 from jsonb_array_elements(j->'entradas') x where x->>'chave' = k_rem and x->'cfops' @> '["5901"]'::jsonb and not (x->>'cancelada')::boolean)
      and exists (select 1 from jsonb_array_elements(j->'emitidas') x where x->>'chave' = k_ret and x->>'empresa' = 'ACN')
      and exists (select 1 from jsonb_array_elements(j->'registros') x where x->>'id' = v_id2::text and x->>'por' is not null)
      and not exists (select 1 from jsonb_array_elements(j->'registros') x where x->>'id' = v_id::text)
      and exists (select 1 from jsonb_array_elements(j->'ops') x where x->>'id' = v_op::text)
    then 'OK    a leitura inteira traz remessa, retorno, registros valendo (sem o cancelado) e a OP' else '<< FALHA leitura inteira' end || E'\n';
  execute 'reset role';

  insert into public.fiscal_entradas_eventos (chave, tp_evento, sequencia) values (k_rem, '110111', 1);
  insert into public.fiscal_eventos (chave, tp_evento, sequencia) values (k_ret, '110111', 1);
  execute 'set local role authenticated';
  j := public.fiscal_veiculos_ler(v_op);
  r := r || case when exists (select 1 from jsonb_array_elements(j->'entradas') x where x->>'chave' = k_rem and (x->>'cancelada')::boolean)
      and exists (select 1 from jsonb_array_elements(j->'emitidas') x where x->>'chave' = k_ret and (x->>'cancelada')::boolean) then 'OK    cancelamento da remessa e do retorno aparecem' else '<< FALHA cancelada' end || E'\n';
  execute 'reset role';

  r := r || case when not has_function_privilege('anon', 'public.fiscal_veiculos_ler(uuid)', 'execute') and not has_function_privilege('anon', 'public.fiscal_veiculo_registrar(jsonb)', 'execute')
      and not has_function_privilege('anon', 'public.fiscal_veiculo_cancelar(uuid,text)', 'execute') then 'OK    a chave pública não executa' else '<< FALHA anon executa' end || E'\n';

  update public.auth_usuarios set abas_permitidas = abas_antes where id = zz;
  total := (length(r) - length(replace(r, E'\n', '')));
  falhas := (length(r) - length(replace(r, '<< FALHA', ''))) / length('<< FALHA');
  -- o total e as falhas na frente: a mensagem comprida é cortada por quem a devolve
  raise exception E'TESTE VEICULOS: % conferencias, % falha(s)\n%\n--\n%', total, falhas,
    coalesce((select string_agg(l, E'\n') from unnest(string_to_array(r, E'\n')) l where l like '<<%'), 'sem falhas'), r;
end
$teste$;
