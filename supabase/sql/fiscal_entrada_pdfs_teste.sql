-- Teste de fiscal_entrada_pdfs.sql (08/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE PDF"). Roda como a conta de teste ZZTESTE com documentos INVENTADOS.
-- Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; n int; msg text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  nf constant text := '42261100000000000191550010000000011123456781';
  ct constant text := '42261100000000000191570010000000021123456782';
  outra constant text := '42261100000000000191550010000000991123456789';
  cnpj_acn text; pdf jsonb; base jsonb; nota jsonb;
begin
  select regexp_replace(cnpj, '\D', '', 'g') into cnpj_acn from public.fiscal_emitentes where codigo = 'ACN';

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.fiscal_entrada_so_pdf(jsonb_build_object('chave', nf));
    r := r || '<< FALHA quem não vê valores registrou' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    quem não vê valores não registra nem anexa' || E'\n'; end;
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';

  base := jsonb_build_object('chave', nf, 'empresa', 'ACN', 'emitente_nome', 'FORNECEDOR INVENTADO', 'emissao_dia', '2026-11-20', 'valor', '150.50', 'arquivo', 'a.pdf');
  for msg, pdf in select * from (values
    ('LP006', base || '{"emissao_dia":"2026-10-20"}'::jsonb), ('LP008', base || '{"valor":"0"}'::jsonb), ('LP004', base || '{"emitente_nome":"  "}'::jsonb),
    ('LP003', base || '{"empresa":"XPTO"}'::jsonb), ('LP010', base || jsonb_build_object('chave', ct))) v(a, b) loop
    begin
      perform public.fiscal_entrada_so_pdf(pdf);
      r := r || '<< FALHA aceitou o que devia dar ' || msg || E'\n';
    exception when others then r := r || case when sqlerrm like msg || '%' then 'OK    recusa com ' || msg else '<< FALHA ' || msg || ' veio ' || sqlerrm end || E'\n'; end;
  end loop;

  j := public.fiscal_entrada_so_pdf(base);
  select count(*) into n from public.fiscal_entradas where chave = nf and so_pdf and empresa = 'ACN' and destinatario_doc = cnpj_acn and emitente_cnpj = '00000000000191' and numero = 1 and serie = 1 and modelo = '55' and autorizada is null and regras = array['P01'] and importada_por_id = zz;
  r := r || case when j->>'tipo' = 'nota' and n = 1 then 'OK    nota só em PDF: o que a chave diz mais o que a pessoa conferiu' else '<< FALHA nota ' || j::text end || E'\n';
  select count(*) into n from public.fiscal_entradas_valores where chave = nf and valor_nf = 150.50;
  r := r || case when n = 1 then 'OK    valor da nota guardado' else '<< FALHA valor' end || E'\n';
  begin
    perform public.fiscal_entrada_so_pdf(base);
    r := r || '<< FALHA registrou duas vezes' || E'\n';
  exception when others then r := r || case when sqlerrm like 'LP009%' then 'OK    não registra duas vezes' else '<< FALHA ' || sqlerrm end || E'\n'; end;
  j := public.fiscal_entrada_so_pdf(base || jsonb_build_object('chave', ct, 'pago_por_nos', true, 'nfe_chaves', jsonb_build_array(nf, 'lixo')));
  select count(*) into n from public.fiscal_ctes where chave = ct and so_pdf and pago_por_nos and tomador_doc = cnpj_acn and nfe_chaves = array[nf];
  r := r || case when j->>'tipo' = 'frete' and n = 1 then 'OK    frete só em PDF, pago por nós, com a nota que transportou' else '<< FALHA frete ' || j::text end || E'\n';

  pdf := jsonb_build_object('chave', nf, 'arquivo', 'privado:notas-entrada/' || nf || '/x.pdf', 'nome', 'x.pdf', 'hash', 'abc', 'tamanho', '10');
  j := public.fiscal_entrada_pdf_anexar(jsonb_build_array(pdf, pdf, pdf || jsonb_build_object('hash', 'def'), pdf || jsonb_build_object('chave', outra), pdf || jsonb_build_object('chave', ct)));
  r := r || case when (j->>'anexados')::int = 3 and (j->>'repetidos')::int = 1 and jsonb_array_length(j->'sem_documento') = 1 then 'OK    anexa 3, não repete o mesmo arquivo e aponta o que não tem documento' else '<< FALHA ' || j::text end || E'\n';
  select count(*) into n from public.fiscal_entradas_pdfs where chave = ct and tipo = 'frete' and empresa = 'ACN' and anexado_por_id = zz;
  r := r || case when n = 1 then 'OK    tipo e empresa vêm do documento' else '<< FALHA tipo/empresa' end || E'\n';
  begin
    perform public.fiscal_entrada_pdf_anexar(jsonb_build_array(pdf || jsonb_build_object('hash', 'zzz', 'arquivo', 'privado:chat/x.pdf')));
    r := r || '<< FALHA aceitou arquivo de outra pasta' || E'\n';
  exception when check_violation then r := r || 'OK    só aceita arquivo da pasta notas-entrada' || E'\n'; end;

  -- o evento de um documento só-PDF não entra (e não será apagado depois)
  j := public.fiscal_entrada_guardar('[]'::jsonb, jsonb_build_array(jsonb_build_object('chave', nf, 'tp_evento', '110111', 'sequencia', '1', 'xml', '<x/>')));
  r := r || case when (j->>'eventos_sem_nota')::int = 1 and (j->>'eventos_novos')::int = 0 then 'OK    evento de documento só-PDF conta como não guardado' else '<< FALHA ' || j::text end || E'\n';

  -- o XML chega e substitui
  nota := jsonb_build_object('chave', nf, 'emitente_cnpj', '00000000000191', 'emitente_nome', 'NOME DO XML', 'numero', '1', 'serie', '1', 'destinatario_doc', cnpj_acn, 'emissao_dia', '2026-11-20',
    'autorizada', null, 'valores', jsonb_build_object('valor_nf', '151.00'), 'itens', jsonb_build_array(jsonb_build_object('n', '1', 'descricao', 'item')), 'regras', '["E04"]'::jsonb, 'xml', '<nfe/>');
  j := public.fiscal_entrada_guardar(jsonb_build_array(nota), '[]'::jsonb);
  select count(*) into n from public.fiscal_entradas e join public.fiscal_entradas_valores v using (chave) where e.chave = nf and not e.so_pdf and e.emitente_nome = 'NOME DO XML' and v.valor_nf = 151.00 and e.qtd_itens = 1;
  r := r || case when (j->>'novas')::int = 1 and n = 1 then 'OK    o XML (mesmo sem protocolo) substitui o registro só-PDF' else '<< FALHA ' || j::text end || E'\n';
  select count(*) into n from public.fiscal_entradas_pdfs where chave = nf;
  r := r || case when n = 2 then 'OK    os PDFs continuam ligados depois da troca' else '<< FALHA pdfs ' || n end || E'\n';
  j := public.fiscal_cte_guardar(jsonb_build_array(jsonb_build_object('chave', ct, 'emitente_cnpj', '00000000000191', 'numero', '2', 'tomador_doc', cnpj_acn, 'autorizada', 'true', 'valores', jsonb_build_object('valor_prestacao', '99'), 'xml', '<cte/>')), '[]'::jsonb);
  select count(*) into n from public.fiscal_ctes where chave = ct and not so_pdf and autorizada;
  r := r || case when (j->>'novos')::int = 1 and n = 1 then 'OK    no frete também' else '<< FALHA ' || j::text end || E'\n';

  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_entradas_pdfs;
  r := r || case when n = 0 then 'OK    quem não vê valores não enxerga os PDFs' else '<< FALHA leu ' || n end || E'\n';
  execute 'reset role';
  r := r || case when not has_function_privilege('anon', 'public.fiscal_entrada_so_pdf(jsonb)', 'execute') and not has_function_privilege('anon', 'public.fiscal_entrada_pdf_anexar(jsonb)', 'execute') and not has_table_privilege('anon', 'public.fiscal_entradas_pdfs', 'select')
      and not has_table_privilege('authenticated', 'public.fiscal_entradas_pdfs', 'delete') then 'OK    chave pública fora; ninguém apaga PDF' else '<< FALHA direitos' end || E'\n';

  raise exception E'TESTE PDF (tudo desfeito)\n%', r;
end
$teste$;
