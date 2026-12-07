-- Teste de fiscal_nota_pdfs.sql (07/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE PDF DA NOTA"). Roda como a conta de teste ZZTESTE,
-- com registros INVENTADOS. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; n int; v_op uuid;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
begin
  set local lock_timeout = '4s';
  select id into v_op from public.oples where excluida_em is null limit 1;
  insert into storage.objects (bucket_id, name) values ('acn-privado', 'notas-emitidas/zzteste/nota.pdf');

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);

  -- 1. com a aba Fiscal e vendo valores
  update public.auth_usuarios set abas_permitidas = '["fiscal"]'::jsonb, ver_valores = true, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  begin
    insert into public.fiscal_nota_pdfs (opl_id, tipo, numero, empresa, arquivo, nome, anexado_por_nome) values (v_op, 'nfe', 'ZZ1', 'ACN', 'privado:notas-emitidas/zzteste/nota.pdf', 'nota.pdf', 'ZZTESTE (conta de teste)');
    r := r || 'OK    Fiscal com valores anexa' || E'\n';
  exception when others then r := r || '<< FALHA Fiscal não anexou: ' || sqlerrm || E'\n'; end;
  insert into public.fiscal_nota_pdfs (opl_id, tipo, numero, empresa, arquivo, nome) values (v_op, 'nfe', 'ZZ1', 'ACN', 'privado:notas-emitidas/zzteste/outra.pdf', 'outra.pdf')
    on conflict (opl_id, tipo, numero) do update set arquivo = excluded.arquivo, nome = excluded.nome;
  select count(*) into n from public.fiscal_nota_pdfs where opl_id = v_op and numero = 'ZZ1' and nome = 'outra.pdf';
  r := r || (case when n = 1 then 'OK    anexar de novo o mesmo número troca o arquivo' else '<< FALHA troca: ' || n end) || E'\n';
  select count(*) into n from public.fiscal_nota_pdfs where numero = 'ZZ1' and anexado_por_nome_pessoa_id = zz;
  r := r || (case when n = 1 then 'OK    o autor é gravado com o ID' else '<< FALHA autor sem ID' end) || E'\n';
  select count(*) into n from storage.objects where name = 'notas-emitidas/zzteste/nota.pdf';
  r := r || (case when n = 1 then 'OK    quem vê valores lê o arquivo' else '<< FALHA leitura do arquivo: ' || n end) || E'\n';
  begin insert into public.fiscal_nota_pdfs (opl_id, tipo, numero, empresa, arquivo, nome) values (v_op, 'nfe', 'ZZ2', 'OUTRA', 'privado:notas-emitidas/x', 'x'); r := r || '<< FALHA aceitou empresa que não existe' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    empresa fora do perfil é recusada' || E'\n'; end;
  begin insert into public.fiscal_nota_pdfs (opl_id, tipo, numero, empresa, arquivo, nome) values (v_op, 'nfe', 'ZZ3', 'ACN', 'https://publico/x.pdf', 'x'); r := r || '<< FALHA aceitou endereço público' || E'\n';
  exception when check_violation then r := r || 'OK    só arquivo privado da pasta das notas' || E'\n'; end;
  begin delete from public.fiscal_nota_pdfs where numero = 'ZZ1'; r := r || '<< FALHA apagou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    ninguém apaga' || E'\n'; end;

  -- 2. sem "Ver valores" (mesmo com a aba Fiscal)
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_nota_pdfs;
  r := r || (case when n = 0 then 'OK    sem Ver valores não lê a tabela' else '<< FALHA leu ' || n end) || E'\n';
  select count(*) into n from storage.objects where name = 'notas-emitidas/zzteste/nota.pdf';
  r := r || (case when n = 0 then 'OK    sem Ver valores não lê o arquivo' else '<< FALHA leu o arquivo' end) || E'\n';
  begin insert into storage.objects (bucket_id, name) values ('acn-privado', 'notas-emitidas/zzteste/b.pdf'); r := r || '<< FALHA enviou sem ver valores' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    sem Ver valores não envia para a pasta' || E'\n'; end;
  begin insert into storage.objects (bucket_id, name) values ('acn-privado', 'agenda/zzteste/b.jpg'); r := r || 'OK    as outras pastas seguem como antes' || E'\n';
  exception when others then r := r || '<< FALHA travou outra pasta: ' || sqlerrm || E'\n'; end;

  -- 3. vê valores, mas sem a aba Fiscal (o Comercial)
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true, abas_permitidas = '["crm"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.fiscal_nota_pdfs where numero = 'ZZ1';
  r := r || (case when n = 1 then 'OK    o Comercial com valores lê' else '<< FALHA Comercial não leu' end) || E'\n';
  select count(*) into n from storage.objects where name = 'notas-emitidas/zzteste/nota.pdf';
  r := r || (case when n = 1 then 'OK    o Comercial com valores abre o arquivo' else '<< FALHA Comercial não abre' end) || E'\n';
  begin insert into public.fiscal_nota_pdfs (opl_id, tipo, numero, empresa, arquivo, nome) values (v_op, 'nfe', 'ZZ4', 'ACN', 'privado:notas-emitidas/x', 'x'); r := r || '<< FALHA Comercial anexou' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    sem a aba Fiscal não anexa' || E'\n'; end;

  execute 'reset role';
  raise exception E'TESTE PDF DA NOTA (tudo desfeito)\n%', r;
end $teste$;
