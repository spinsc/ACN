-- Teste de fiscal_servicos.sql (08/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE SERVICOS"). Roda como a conta de teste ZZTESTE com documentos INVENTADOS.
-- Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  k1 constant text := '42119002200000000000191000000000000126110000000001';
  k2 constant text := '42119002200000000000191000000000000226110000000002';
  k3 constant text := '42119002200000000000191000000000000326110000000003';
  cnpj_acn text; base jsonb; pdf jsonb;
begin
  select regexp_replace(cnpj, '\D', '', 'g') into cnpj_acn from public.fiscal_emitentes where codigo = 'ACN';
  base := jsonb_build_object('chave', k1, 'numero', '1', 'origem', 'pdf', 'tomador_doc', cnpj_acn, 'prestador_doc', '00000000000191', 'prestador_nome', 'PRESTADOR INVENTADO',
    'emissao_dia', '2026-11-05', 'competencia', '2026-11-05', 'arquivo', 'a.pdf', 'valores', jsonb_build_object('valor_servico', '100', 'ret_iss', '3', 'valor_liquido', '97', 'descricao', 'SERVICO INVENTADO'));

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.fiscal_servico_guardar(jsonb_build_array(base));
    r := r || '<< FALHA quem não vê valores guardou' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    quem não vê valores não guarda' || E'\n'; end;
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';

  j := public.fiscal_servico_guardar(jsonb_build_array(base, base || jsonb_build_object('chave', k2, 'tomador_doc', '00000000000191'), base || '{"chave":"123"}'::jsonb, base || jsonb_build_object('chave', k3, 'prestador_nome', '  ')));
  r := r || case when (j->>'novas')::int = 1 and jsonb_array_length(j->'recusadas') = 3
    and (j->'recusadas') @> jsonb_build_array(jsonb_build_object('motivo', 'nao_e_nosso'), jsonb_build_object('motivo', 'chave'), jsonb_build_object('motivo', 'incompleta'))
    then 'OK    guarda a nossa e recusa: tomador de fora, chave errada, sem prestador' else '<< FALHA ' || j::text end || E'\n';
  select count(*) into n from public.fiscal_servicos s join public.fiscal_servicos_valores v using (chave) where chave = k1 and so_pdf and not cancelada and empresa = 'ACN' and numero = 1 and guardada_por_id = zz and v.valor_liquido = 97 and v.descricao = 'SERVICO INVENTADO';
  r := r || case when n = 1 then 'OK    lida do PDF: empresa pelo tomador, valores à parte' else '<< FALHA gravação' end || E'\n';

  j := public.fiscal_servico_guardar(jsonb_build_array(base));
  r := r || case when (j->>'repetidas')::int = 1 and (j->>'novas')::int = 0 then 'OK    não guarda duas vezes' else '<< FALHA ' || j::text end || E'\n';
  j := public.fiscal_servico_guardar(jsonb_build_array(base || '{"cancelada":true}'::jsonb));
  select count(*) into n from public.fiscal_servicos where chave = k1 and cancelada and cancelada_em is not null;
  r := r || case when (j->>'canceladas')::int = 1 and n = 1 then 'OK    o PDF carimbado como cancelada cancela a guardada' else '<< FALHA ' || j::text end || E'\n';

  pdf := jsonb_build_object('chave', k1, 'arquivo', 'privado:notas-servico/' || k1 || '/x.pdf', 'nome', 'x.pdf', 'hash', 'abc', 'tamanho', '10');
  j := public.fiscal_servico_pdf_anexar(jsonb_build_array(pdf, pdf, pdf || jsonb_build_object('chave', k2)));
  r := r || case when (j->>'anexados')::int = 1 and (j->>'repetidos')::int = 1 and jsonb_array_length(j->'sem_documento') = 1 then 'OK    anexa uma vez e aponta o que não tem nota' else '<< FALHA ' || j::text end || E'\n';
  begin
    perform public.fiscal_servico_pdf_anexar(jsonb_build_array(pdf || jsonb_build_object('hash', 'zzz', 'arquivo', 'privado:notas-entrada/x.pdf')));
    r := r || '<< FALHA aceitou arquivo de outra pasta' || E'\n';
  exception when check_violation then r := r || 'OK    só aceita arquivo da pasta notas-servico' || E'\n'; end;

  j := public.fiscal_servico_guardar(jsonb_build_array(base || jsonb_build_object('origem', 'xml', 'xml', '<NFSe/>', 'cancelada', false, 'valores', jsonb_build_object('valor_servico', '101', 'valor_liquido', '98'))));
  select count(*) into n from public.fiscal_servicos s join public.fiscal_servicos_valores v using (chave) where chave = k1 and not so_pdf and cancelada and v.valor_servico = 101;
  r := r || case when (j->>'completadas')::int = 1 and n = 1 then 'OK    o XML completa o que veio do PDF e não descancela' else '<< FALHA ' || j::text end || E'\n';
  select count(*) into n from public.fiscal_servicos_arquivos where chave = k1;
  r := r || case when n = 2 then 'OK    o PDF continua ligado e o XML foi guardado' else '<< FALHA arquivos ' || n end || E'\n';

  j := public.fiscal_servico_guardar(jsonb_build_array(base || jsonb_build_object('chave', k2, 'numero', '2')));
  j := public.fiscal_servico_guardar('[]'::jsonb, jsonb_build_array(jsonb_build_object('chave', k2, 'xml', '<evento/>'), jsonb_build_object('chave', k3, 'xml', '<evento/>')));
  r := r || case when (j->>'eventos_aplicados')::int = 1 and (j->>'eventos_sem_nota')::int = 1 then 'OK    o evento cancela a nota guardada e aponta o de nota que não está' else '<< FALHA ' || j::text end || E'\n';
  j := public.fiscal_servico_guardar('[]'::jsonb, jsonb_build_array(jsonb_build_object('chave', k2, 'xml', '<evento/>')));
  r := r || case when (j->>'eventos_repetidos')::int = 1 then 'OK    o mesmo evento não conta duas vezes' else '<< FALHA ' || j::text end || E'\n';

  begin
    delete from public.fiscal_servicos where chave = k1;
    r := r || '<< FALHA conseguiu apagar' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    ninguém apaga' || E'\n'; end;

  -- sem "ver valores": vê o cabeçalho e não vê dinheiro nem arquivo
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_servicos where chave = k1;
  r := r || case when n = 1 then 'OK    sem ver valores: vê a nota' else '<< FALHA cabeçalho' end || E'\n';
  select (select count(*) from public.fiscal_servicos_valores) + (select count(*) from public.fiscal_servicos_arquivos) into n;
  r := r || case when n = 0 then 'OK    sem ver valores: nenhum valor, XML ou PDF' else '<< FALHA vazou ' || n end || E'\n';

  -- só com a aba Compras (sem Fiscal nem Financeiro, sem ser Admin): não vê nada
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true, abas_permitidas = '["compras"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_servicos;
  r := r || case when n = 0 then 'OK    quem só tem Compras não vê notas de serviço' else '<< FALHA compras vê ' || n end || E'\n';
  begin
    perform public.fiscal_servico_guardar(jsonb_build_array(base || jsonb_build_object('chave', k3)));
    r := r || '<< FALHA compras guardou' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    quem só tem Compras não guarda' || E'\n'; end;

  execute 'reset role';
  raise exception E'TESTE SERVICOS\n%', r;
end
$teste$;
