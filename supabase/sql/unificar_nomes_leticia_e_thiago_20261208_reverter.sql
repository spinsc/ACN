-- Desfaz a unificação de 08/12/2026: devolve o nome do usuário da Leticia e regrava, em cada linha copiada,
-- as colunas de pessoa como estavam. NÃO APLICADO: é o caminho de volta. Aplicar fora do horário de uso.
set local lock_timeout = '5s';

do $do$
declare
  t record; liga text; seta text;
begin
  update public.auth_usuarios set nome = 'LETICIA RUBIK HINTZ' where id = '9c54265c-cd82-464e-8543-c93a22a83807' and nome = 'LETICIA HINTZ';

  for t in select distinct a.tabela from public.unificacao_nomes_20261208_antes a where position('.' in a.tabela) = 0 loop
    select string_agg(format('q.%I::text = b.linha->>%L', att.attname, att.attname), ' and ') into liga
      from pg_index i join pg_attribute att on att.attrelid = i.indrelid and att.attnum = any (i.indkey)
     where i.indrelid = format('public.%I', t.tabela)::regclass and i.indisprimary;
    select string_agg(format('%1$I = b.linha->>%1$L, %2$I = (b.linha->>%2$L)::uuid', c.coluna, c.id_coluna), ', ') into seta
      from public.pessoa_colunas c where c.tabela = t.tabela and c.tipo = 'nome';
    execute format('alter table public.%I disable trigger user', t.tabela);
    execute format('update public.%I q set %s from public.unificacao_nomes_20261208_antes b where b.tabela = %L and %s', t.tabela, seta, t.tabela, liga);
    execute format('alter table public.%I enable trigger user', t.tabela);
  end loop;

  for t in select c.tabela, c.coluna from public.pessoa_colunas_lista c
            where exists (select 1 from public.unificacao_nomes_20261208_antes a where a.tabela = c.tabela || '.' || c.coluna) loop
    select string_agg(format('q.%I::text = b.linha->>%L', att.attname, att.attname), ' and ') into liga
      from pg_index i join pg_attribute att on att.attrelid = i.indrelid and att.attnum = any (i.indkey)
     where i.indrelid = format('public.%I', t.tabela)::regclass and i.indisprimary;
    execute format('alter table public.%I disable trigger user', t.tabela);
    execute format('update public.%I q set %I = b.linha->%L from public.unificacao_nomes_20261208_antes b where b.tabela = %L and %s', t.tabela, t.coluna, t.coluna, t.tabela || '.' || t.coluna, liga);
    execute format('alter table public.%I enable trigger user', t.tabela);
  end loop;
end $do$;
