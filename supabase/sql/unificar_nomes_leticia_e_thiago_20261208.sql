-- Pedido do Matheus Spinelli em 08/12/2026: o filtro de responsáveis do Comercial mostrava duas Leticias e dois Thiagos.
-- Ficam LETICIA HINTZ e THIAGO MEDEIROS (o nome que o RH já usa).
--
--   * Leticia: o USUÁRIO é renomeado de "LETICIA RUBIK HINTZ" para "LETICIA HINTZ"; o gatilho leva o nome novo, pelo ID,
--     a todos os registros dela (inclusive os escritos só "LETICIA").
--   * Thiago: o usuário já se chama "THIAGO MEDEIROS"; só ficaram registros antigos com o nome completo (mesma propagação
--     por ID) e 12 OPs com o vendedor escrito só "THIAGO" (todas com ele de responsável comercial).
--
-- O nome civil da ficha do RH (nome_completo) não muda. Antes de trocar, cada linha afetada é copiada inteira para
-- unificacao_nomes_20261208_antes (trancada: RLS sem política). Tudo ou nada. Desfazer: o arquivo _reverter.sql.
set local lock_timeout = '5s';

create table public.unificacao_nomes_20261208_antes (id bigint generated always as identity primary key, tabela text not null, linha jsonb not null);
create table public.unificacao_nomes_20261208_contagem (tabela text not null, coluna text not null, linhas integer not null);
alter table public.unificacao_nomes_20261208_antes enable row level security;
alter table public.unificacao_nomes_20261208_contagem enable row level security;
revoke all on public.unificacao_nomes_20261208_antes, public.unificacao_nomes_20261208_contagem from anon;

do $do$
declare
  t record; cond text; n bigint;
  l  uuid := '9c54265c-cd82-464e-8543-c93a22a83807';  -- usuário da Leticia
  th uuid := '4f1d9c15-fea5-4771-a40f-b9fb49207f21';  -- usuário do Thiago
  nl text := 'LETICIA HINTZ';
  nt text := 'THIAGO MEDEIROS';
  marca_l jsonb; marca_t jsonb;
begin
  if not exists (select 1 from public.auth_usuarios where id = l and nome = 'LETICIA RUBIK HINTZ') then
    raise exception 'o usuário da Leticia não está mais como LETICIA RUBIK HINTZ';
  end if;
  if not exists (select 1 from public.auth_usuarios where id = th and nome = nt) then
    raise exception 'o usuário do Thiago não está como THIAGO MEDEIROS';
  end if;

  -- 1) cópia do antes: as linhas inteiras que vão mudar
  for t in select tabela from public.pessoa_colunas where tipo = 'nome' and tabela <> 'auth_usuarios' group by tabela loop
    select string_agg(format(
             '(((q.%1$I = %3$L and q.%2$I is distinct from %4$L) or (q.%1$I = %5$L and q.%2$I is distinct from %6$L)) and position(''@'' in coalesce(q.%2$I::text, '''')) = 0)',
             c.id_coluna, c.coluna, l, nl, th, nt), ' or ')
      into cond from public.pessoa_colunas c where c.tabela = t.tabela and c.tipo = 'nome';
    if t.tabela = 'oples' then cond := cond || ' or public.pessoa_chave(q.vendedor) = ''thiago'''; end if;
    execute format('insert into public.unificacao_nomes_20261208_antes (tabela, linha) select %L, to_jsonb(q) from public.%I q where %s', t.tabela, t.tabela, cond);
  end loop;

  marca_l := jsonb_build_array(jsonb_build_object('pessoa_id', l::text));
  marca_t := jsonb_build_array(jsonb_build_object('pessoa_id', th::text));
  for t in select * from public.pessoa_colunas_lista loop
    execute format('insert into public.unificacao_nomes_20261208_antes (tabela, linha) select %L, to_jsonb(q) from public.%I q where jsonb_typeof(q.%I) = ''array'' and (q.%I @> $1 or q.%I @> $2)',
                   t.tabela || '.' || t.coluna, t.tabela, t.coluna, t.coluna, t.coluna) using marca_l, marca_t;
  end loop;

  -- 2) contagem por coluna (o que vai mudar)
  for t in select * from public.pessoa_colunas where tipo = 'nome' and tabela <> 'auth_usuarios' loop
    execute format('select count(*) from public.%I where ((%I = $1 and %I is distinct from $2) or (%I = $3 and %I is distinct from $4)) and position(''@'' in coalesce(%I::text, '''')) = 0',
                   t.tabela, t.id_coluna, t.coluna, t.id_coluna, t.coluna, t.coluna) into n using l, nl, th, nt;
    if n > 0 then insert into public.unificacao_nomes_20261208_contagem values (t.tabela, t.coluna, n); end if;
  end loop;
  select count(*) into n from public.oples where public.pessoa_chave(vendedor) = 'thiago';
  if n <> 12 then raise exception 'esperava 12 OPs com vendedor THIAGO, achei %', n; end if;
  insert into public.unificacao_nomes_20261208_contagem values ('oples', 'vendedor (escrito só THIAGO)', n);

  -- 3) a troca
  update public.auth_usuarios set nome = nl where id = l;          -- o gatilho propaga pelo ID
  update public.usuarios_renomeios set feito_por = 'Matheus Spinelli' where usuario_id = l and nome_depois = nl and feito_por = 'sistema';
  perform public.pessoa_propagar_nome(th);

  alter table public.oples disable trigger user;
  update public.oples set vendedor = nt, vendedor_pessoa_id = th where public.pessoa_chave(vendedor) = 'thiago' and responsavel_comercial = nt;
  get diagnostics n = row_count;
  alter table public.oples enable trigger user;
  if n <> 12 then raise exception 'esperava trocar 12 OPs, troquei %', n; end if;

  -- 4) conferência: não pode sobrar nome antigo em coluna de pessoa nenhuma
  for t in select * from public.pessoa_colunas where tipo = 'nome' loop
    execute format('select count(*) from public.%I where public.pessoa_chave(%I::text) in (''leticia rubik hintz'', ''thiago carlos siqueira medeiros'')', t.tabela, t.coluna) into n;
    if n > 0 then raise exception 'sobrou nome antigo em %.% (% linhas)', t.tabela, t.coluna, n; end if;
  end loop;
end $do$;
