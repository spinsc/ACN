-- Conferências da função almox_fila_marcas. Só lê; o resultado sai na mensagem de erro (nada é gravado).
do $$
declare
  etapas text[] := array['Aguardando Almox', 'Aguardando Embalagem'];
  na_funcao int; na_tabela int; diferentes int; muda boolean; anonimo boolean; logado boolean; invocador boolean;
begin
  select count(*) into na_funcao from public.almox_fila_marcas(etapas);
  select count(*) into na_tabela from public.oples where status_geral = any (etapas);
  select count(*) into diferentes from public.almox_fila_marcas(etapas) m join public.oples o on o.id = m.id where m.marca <> md5(o::text);
  -- a marca tem de mudar quando qualquer campo muda (conferido numa cópia em memória, sem gravar)
  select md5(o::text) <> md5((jsonb_populate_record(o, '{"responsavel_almox":"zz-outro"}'::jsonb))::text) into muda from public.oples o limit 1;
  select has_function_privilege('anon', 'public.almox_fila_marcas(text[])', 'execute') into anonimo;
  select has_function_privilege('authenticated', 'public.almox_fila_marcas(text[])', 'execute') into logado;
  select not prosecdef into invocador from pg_proc where proname = 'almox_fila_marcas';
  raise exception 'CONFERÊNCIA: fila % = tabela % | marcas diferentes % | muda com o conteúdo % | chave pública executa % | quem entrou executa % | com as regras de quem chama %',
    na_funcao, na_tabela, diferentes, muda, anonimo, logado, invocador;
end $$;
