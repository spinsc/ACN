-- Desfaz a unificação dos 11 nomes de 08/12/2026: devolve o nome de cada usuário e regrava cada campo como estava.
-- NÃO APLICADO: é o caminho de volta. Aplicar fora do horário de uso.
set local lock_timeout = '5s';

update public.auth_usuarios u set nome = p.antes
  from public.unificacao_nomes_20261208_rh_pares p
 where u.id = p.uid and u.nome = p.depois;

do $do$
declare t record; tab text; liga text;
begin
  for t in select distinct tabela, coluna from public.unificacao_nomes_20261208_rh_antes loop
    tab := regexp_replace(t.tabela, '^lista:', '');
    select string_agg(format('q.%I::text = b.chave->>%L', a.attname, a.attname), ' and ') into liga
      from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey)
     where i.indrelid = format('public.%I', tab)::regclass and i.indisprimary;
    execute format('alter table public.%I disable trigger user', tab);
    execute format('update public.%I q set %I = %s from public.unificacao_nomes_20261208_rh_antes b where b.tabela = %L and b.coluna = %L and %s',
                   tab, t.coluna, case when t.tabela like 'lista:%' then 'b.valor' else 'b.valor #>> ''{}''' end, t.tabela, t.coluna, liga);
    execute format('alter table public.%I enable trigger user', tab);
  end loop;
end $do$;
