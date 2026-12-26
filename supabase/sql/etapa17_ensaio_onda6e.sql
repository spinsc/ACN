-- ENSAIO da onda 6e (25/12/2026): aplica as duas partes dentro de um bloco que termina em erro de propósito (NADA fica gravado) e confere com o crachá simulado de TODAS as pessoas ativas
--   e, na conta de teste, com cada setor. Quem pode ver cada formação é recalculado aqui, direto das tabelas, sem usar as funções da onda.
-- Confere ler, alterar, criar, criar versão, ligar a um processo, o histórico, as propostas, as funções sem preço, o "Ver como", o texto das regras, o tempo de leitura e a reversão da trava.
-- Cole o arquivo todo no SQL do banco; a mensagem de erro final é o resultado. Só fora do horário (as tabelas da formação ficam travadas até o fim). Os blocos $aplica$, $trava2$ e $desfaz$ são os arquivos da onda.
create function pg_temp.entra(p_uid uuid, p_sid text default null) returns void language plpgsql as $f$
begin
  if p_uid is null then perform set_config('request.jwt.claims', '', true); execute 'set local role anon';
  else perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated', 'session_id', p_sid)::text, true); execute 'set local role authenticated'; end if;
end $f$;
-- faz com o crachá da pessoa e desfaz; "select" devolve o texto, o resto quantas linhas pegou
create function pg_temp.tenta(p_uid uuid, p_sql text, p_sid text default null) returns text language plpgsql as $f$
declare n bigint; m text;
begin
  perform pg_temp.entra(p_uid, p_sid);
  begin
    if p_sql ~* '^select' then execute p_sql into m; m := coalesce(m, 'nulo'); else execute p_sql; get diagnostics n = row_count; m := 'ok:' || n; end if;
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate; end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
create function pg_temp.regras(p text[]) returns text language sql as $f$
  select string_agg(concat_ws('|', tablename, policyname, permissive, cmd, roles::text, qual, with_check), E'\n' order by tablename, policyname) from pg_policies where schemaname = 'public' and tablename = any(p) $f$;
create function pg_temp.setor(p text) returns text language sql as $f$
  select case p when 'CRM' then 'Comercial' when 'Gerente Comercial' then 'Comercial' when 'Gerente de Licitações' then 'Licitações' else replace(p, 'Gerente ', '') end $f$;

do $ensaio$
declare tabs text[] := array['cotacoes_precos', 'cotacoes_precos_vinculos', 'cotacoes_propostas', 'cotacoes_precos_log', 'cotacoes_aprovacoes', 'cotacoes_precos_ordens_compra', 'cotacoes_precos_relacionadas'];
  achados text := ''; testes int := 0; falhas int := 0; pessoas int := 0; quadro text := ''; antes_regras text; datas text; got text; esp text; t text; x record; u record; n bigint; total bigint; vejo uuid[]; k uuid; mostra uuid;
  adm uuid; ger uuid; com uuid; fora uuid; zz uuid; inativo uuid; card uuid; lic uuid; t0 timestamptz := clock_timestamp(); t1 timestamptz; tempos text := '';
begin
  set local lock_timeout = '3s'; set local statement_timeout = '110s';
  create temp table gente on commit drop as select id, auth_id, perfil, coalesce(abas_permitidas, '[]'::jsonb) abas, coalesce(ativo, false) ativo, email ilike 'zzteste%' teste, nome from public.auth_usuarios where auth_id is not null;
  select auth_id into adm from gente where ativo and perfil = 'Admin' order by nome limit 1; select auth_id into ger from gente where ativo and perfil like 'Gerente%' order by nome limit 1;
  select auth_id into com from gente where ativo and perfil = 'Comercial' and not teste order by nome limit 1; select auth_id into zz from gente where ativo and teste limit 1; select auth_id into inativo from gente where not ativo limit 1;
  select g.auth_id into fora from gente g where ativo and perfil = 'Compras' and not teste and not exists (select 1 from public.cotacoes_precos c where c.criado_por_pessoa_id = g.id) order by nome limit 1;
  select id into card from public.crm_oportunidades order by id limit 1; select id into lic from public.licitacoes order by id limit 1;
  if adm is null or ger is null or com is null or fora is null or zz is null or card is null or lic is null then raise exception 'ENSAIO: faltou alguém (%, %, %, %, %, %, %)', adm is null, ger is null, com is null, fora is null, zz is null, card is null, lic is null; end if;
  insert into public.ver_como_sessoes (session_id, admin_auth_id, como_auth_id, expira_em) values ('zzteste-6e', adm, fora, now() + interval '1 hour');
  -- uma aprovação e uma ligação com OC inventadas, porque as tabelas podem estar vazias (somem no fim)
  insert into public.cotacoes_aprovacoes (cotacao_id, solicitado_por) select id, 'ZZTESTE' from public.cotacoes_precos where excluida_em is null order by id limit 1;
  antes_regras := pg_temp.regras(tabs); select md5(string_agg(id::text || atualizado_em::text, ',' order by id)) into datas from public.cotacoes_precos; select count(*) into total from public.cotacoes_precos where excluida_em is null;
    perform pg_temp.entra(com); perform count(*) from public.cotacoes_precos_vinculos; t1 := clock_timestamp(); select length(json_agg(z)::text) into n from public.cotacoes_precos z; tempos := tempos || 'Comercial antes ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
    perform pg_temp.entra(fora); perform count(*) from public.cotacoes_precos_vinculos; t1 := clock_timestamp(); select length(json_agg(z)::text) into n from public.cotacoes_precos z; tempos := tempos || 'Compras antes ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
  execute $aplica$
create or replace function public.formacao_setor_do_perfil(p_perfil text)
returns text language sql immutable set search_path to 'public', 'pg_temp' as $$
  -- "Gerente Comercial" e "CRM" são o Comercial; "Gerente de Licitações", as Licitações; os demais, o próprio perfil
  select case when btrim(coalesce(p_perfil, '')) = '' then null when btrim(p_perfil) = 'CRM' then 'Comercial' else regexp_replace(btrim(p_perfil), '^gerente( de| do| da)? ', '', 'i') end
$$;

alter table public.cotacoes_precos add column if not exists setor_origem text;
comment on column public.cotacoes_precos.setor_origem is 'Setor de quem criou a primeira versão, no dia em que criou. Gravado pelo banco; não muda.';

create or replace function public.formacao_setor_de_origem()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if tg_op = 'UPDATE' then   -- ninguém que entrou muda; só o preenchimento abaixo, que roda sem crachá, escreve onde está vazio
    if old.setor_origem is not null or public.usuario_atual_id() is not null then new.setor_origem := old.setor_origem; end if;
    return new;
  end if;
  -- a versão nova é da mesma família; a formação nova leva o setor de quem cria (o gatilho das pessoas, que roda antes, já achou quem é)
  if new.versao_raiz_id is not null then
    select r.setor_origem into new.setor_origem from public.cotacoes_precos r where r.id = new.versao_raiz_id;
  else
    select public.formacao_setor_do_perfil(u.perfil) into new.setor_origem from public.auth_usuarios u where u.id = coalesce(new.criado_por_pessoa_id, public.usuario_atual_id());
  end if;
  return new;
end $$;
revoke all on function public.formacao_setor_de_origem() from public, anon, authenticated;
drop trigger if exists setor_de_origem on public.cotacoes_precos;
create trigger setor_de_origem before insert or update of setor_origem on public.cotacoes_precos for each row execute function public.formacao_setor_de_origem();

-- As que já existem recebem o setor de hoje de quem criou a primeira versão (decisão do Matheus, 25/12/2026). O gatilho da data de alteração fica parado, senão todas pareceriam mexidas agora.
alter table public.cotacoes_precos disable trigger trg_cotacoes_precos_updated;
update public.cotacoes_precos c set setor_origem = public.formacao_setor_do_perfil(u.perfil)
  from public.cotacoes_precos r left join public.auth_usuarios u on u.id = r.criado_por_pessoa_id
 where r.id = coalesce(c.versao_raiz_id, c.id) and c.setor_origem is null and u.perfil is not null;
alter table public.cotacoes_precos enable trigger trg_cotacoes_precos_updated;

-- ── 2. Quem vê o quê ──
create or replace function public.formacao_ve_tudo()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce((select u.perfil = 'Admin' or u.perfil ilike 'gerente%' from public.auth_usuarios u where u.id = public.usuario_atual_id()), false)
$$;

-- As famílias (código da primeira versão) que a pessoa vê. A regra de acesso a chama UMA vez por consulta.
create or replace function public.formacao_familias_que_vejo()
returns uuid[] language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  with eu as materialized (
    select u.id, public.formacao_setor_do_perfil(u.perfil) as setor from public.auth_usuarios u where u.id = public.usuario_atual_id()
  ), linhas as materialized (
    select c.id, coalesce(c.versao_raiz_id, c.id) as raiz, c.criado_por_pessoa_id as pessoa, c.licitacao_id, c.crm_oportunidade_id, c.excluida_em is null as viva from public.cotacoes_precos c
  ), raizes as materialized (
    select c.id as raiz, coalesce(c.setor, c.setor_origem) as setor from public.cotacoes_precos c where c.versao_raiz_id is null
  )
  select coalesce(array_agg(distinct x.raiz), '{}'::uuid[]) from (
    select l.raiz from linhas l join eu on l.pessoa = eu.id                                                   -- as minhas
    union all
    select r.raiz from raizes r join eu on r.setor = eu.setor                                                 -- as do meu setor (o marcado ou, sem marca, o de origem)
    union all
    select r.raiz from raizes r join linhas l on l.raiz = r.raiz cross join eu                                -- o processo é do meu setor
     where l.viva and r.setor is distinct from 'reservado' and (   -- a versão excluída não abre a família pela ligação que tinha
          (eu.setor = 'Licitações' and (l.licitacao_id is not null or exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = l.id and v.tipo = 'licitacao')))
       or (eu.setor = 'Comercial' and (l.crm_oportunidade_id is not null or exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = l.id and v.tipo = 'crm'))))
  ) x
$$;

-- Todas as versões das famílias que a pessoa vê (para o histórico, as propostas, as aprovações e os vínculos)
create or replace function public.formacao_ids_que_vejo()
returns uuid[] language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(array_agg(c.id), '{}'::uuid[]) from public.cotacoes_precos c
   where coalesce(c.versao_raiz_id, c.id) = any((select public.formacao_familias_que_vejo())::uuid[])
$$;

-- ── 3. O que o trabalho precisa saber SEM preço (qualquer pessoa que entrou) ──
-- Os itens da formação de um card ou de uma licitação, para lançar a OP e montar a lista da ata: nome, quantidade, marca, modelo, lote, item e subgrupo, e a ligação com o cadastro.
create or replace function public.formacao_itens_da_venda(p_crm uuid default null, p_licitacao uuid default null)
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'nome', c.nome, 'versao', c.versao, 'status', c.status, 'vencedora', c.vencedora, 'criado_em', c.criado_em,
      'por_vinculo', exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = c.id and ((v.tipo = 'crm' and v.processo_id = p_crm) or (v.tipo = 'licitacao' and v.processo_id = p_licitacao))),
      'parametros_globais', jsonb_strip_nulls(jsonb_build_object('lote_qtd', c.parametros_globais -> 'lote_qtd', 'lote_por_grupo', c.parametros_globais -> 'lote_por_grupo', 'qtd_subgrupo', c.parametros_globais -> 'qtd_subgrupo')),
      'itens', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('produto', t.i -> 'produto', 'qt', t.i -> 'qt', 'marca', t.i -> 'marca', 'modelo', t.i -> 'modelo',
                         'lote_nome', t.i -> 'lote_nome', 'grupo_nome', t.i -> 'grupo_nome', 'subgrupo_nome', t.i -> 'subgrupo_nome', 'kit_id', t.i -> 'kit_id', 'item_id', t.i -> 'item_id')) order by t.n), '[]'::jsonb)
                  from jsonb_array_elements(case when jsonb_typeof(c.itens) = 'array' then c.itens else '[]'::jsonb end) with ordinality as t(i, n))
    ) order by c.criado_em desc), '[]'::jsonb)
    from public.cotacoes_precos c
   where (select public.esta_logado()) and c.excluida_em is null
     and (c.crm_oportunidade_id = p_crm or c.licitacao_id = p_licitacao
       or c.id in (select v.cotacao_id from public.cotacoes_precos_vinculos v where (v.tipo = 'crm' and v.processo_id = p_crm) or (v.tipo = 'licitacao' and v.processo_id = p_licitacao)))
$$;

-- Ficha sem preço (dossiê da OP, formações ligadas a uma compra). p_com_versoes: traz também as versões das famílias pedidas.
create or replace function public.formacao_fichas(p_ids uuid[], p_com_versoes boolean default false)
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'nome', c.nome, 'versao', c.versao, 'versao_raiz_id', c.versao_raiz_id, 'status', c.status, 'vencedora', c.vencedora,
      'criado_em', c.criado_em, 'criado_por', c.criado_por, 'numero_cotacao', c.numero_cotacao, 'orgao_cliente', c.orgao_cliente
    )), '[]'::jsonb)
    from public.cotacoes_precos c
   where (select public.esta_logado()) and c.excluida_em is null
     and (c.id = any(p_ids) or (p_com_versoes and c.versao_raiz_id = any(p_ids)))
$$;

-- Busca para ligar uma formação a uma demanda: número e nome, sem preço
create or replace function public.formacao_buscar(p_termo text)
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.criado_em desc), '[]'::jsonb) from (
    select c.id, c.nome, c.numero_cotacao, c.versao, c.criado_em from public.cotacoes_precos c
     where (select public.esta_logado()) and c.excluida_em is null and length(btrim(coalesce(p_termo, ''))) >= 2
       and exists (select 1 from unnest(array[c.nome, c.numero_cotacao, c.empresa, c.orgao_cliente]) t(x) where strpos(lower(t.x), lower(btrim(p_termo))) > 0)   -- o termo vale como texto, sem curinga
     order by c.criado_em desc limit 8
  ) x
$$;

-- Antes de apagar um kit do Cadastro de produtos: TODAS as formações que o usam, mesmo as que a pessoa não vê
create or replace function public.formacao_que_usam_kit(p_kit text)
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'numero_cotacao', c.numero_cotacao, 'status', c.status)), '[]'::jsonb)
    from public.cotacoes_precos c
   where (select public.esta_logado()) and c.excluida_em is null and c.itens @> jsonb_build_array(jsonb_build_object('kit_id', p_kit))
$$;

-- Renomear categoria leva TODAS as formações dela, não só as que a pessoa vê (as mesmas pessoas que a tela já deixa: Admin, gerentes e as equipes de Comercial e Licitações)
create or replace function public.formacao_renomear_categoria(p_de text, p_para text)
returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_perfil text := (select public.perfil_atual()); n integer;
begin
  if v_perfil is null or not (v_perfil = 'Admin' or v_perfil ilike 'gerente%' or v_perfil in ('Comercial', 'CRM', 'Licitações')) then
    raise exception 'Somente gerentes e as equipes de Comercial e Licitações renomeiam categorias.';
  end if;
  if btrim(coalesce(p_para, '')) = '' then raise exception 'Informe o novo nome da categoria.'; end if;
  update public.cotacoes_precos set tipo = btrim(p_para) where tipo = p_de and excluida_em is null;
  get diagnostics n = row_count;
  return n;
end $$;

-- ── 4. Quem pode chamar: quem entrou; a chave pública não ──
do $g$
declare f text;
begin
  foreach f in array array['formacao_setor_do_perfil(text)', 'formacao_ve_tudo()', 'formacao_familias_que_vejo()', 'formacao_ids_que_vejo()', 'formacao_itens_da_venda(uuid,uuid)',
    'formacao_fichas(uuid[],boolean)', 'formacao_buscar(text)', 'formacao_que_usam_kit(text)', 'formacao_renomear_categoria(text,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $g$;
$aplica$;
  -- a parte 1 sozinha não muda nada do que se vê
testes := testes + 1; if exists (select 1 from public.cotacoes_precos where setor_origem is null) then falhas := falhas + 1; achados := achados || E'\n  ' || 'formação sem setor de origem: ' || (select count(*) from public.cotacoes_precos where setor_origem is null); end if;
testes := testes + 1; if datas is distinct from (select md5(string_agg(id::text || atualizado_em::text, ',' order by id)) from public.cotacoes_precos) then falhas := falhas + 1; achados := achados || E'\n  ' || 'o preenchimento mudou a data de alteração'; end if;
testes := testes + 1; if pg_temp.regras(tabs) is distinct from antes_regras then falhas := falhas + 1; achados := achados || E'\n  ' || 'a parte 1 mexeu nas regras de acesso'; end if;
  for x in select auth_id, perfil from gente where ativo loop testes := testes + 1; if pg_temp.tenta(x.auth_id, 'select count(*) from public.cotacoes_precos') <> total::text then falhas := falhas + 1; achados := achados || E'\n  ' || 'só com a parte 1, ' || x.perfil || ' deixou de ver'; end if; end loop;
  -- quem deve ver o quê, recalculado sem as funções da onda (a excluída entra só na conta do histórico)
  create temp table f on commit drop as select c.id, coalesce(c.versao_raiz_id, c.id) raiz, c.criado_por_pessoa_id pessoa, c.excluida_em is null viva, coalesce(r.setor, pg_temp.setor(p.perfil)) setor,
      exists (select 1 from public.cotacoes_precos i where i.excluida_em is null and coalesce(i.versao_raiz_id, i.id) = r.id and (i.licitacao_id is not null or exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = i.id and v.tipo = 'licitacao'))) na_licitacao,
      exists (select 1 from public.cotacoes_precos i where i.excluida_em is null and coalesce(i.versao_raiz_id, i.id) = r.id and (i.crm_oportunidade_id is not null or exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = i.id and v.tipo = 'crm'))) no_card
    from public.cotacoes_precos c join public.cotacoes_precos r on r.id = coalesce(c.versao_raiz_id, c.id) left join public.auth_usuarios p on p.id = r.criado_por_pessoa_id;
  execute $x$ create view public.auth_usuarios_eu with (security_invoker = false) as select id, nome from public.auth_usuarios where id = public.usuario_atual_id(); grant select on public.auth_usuarios_eu to authenticated;
    create function public.zz_cria() returns text language plpgsql security invoker as $c$ declare s text; begin
      insert into public.cotacoes_precos (nome, criado_por, numero_cotacao, status, versao) select 'ZZTESTE', nome, 'ZZTESTE', 'rascunho', 1 from public.auth_usuarios_eu returning setor_origem into s; return s; end $c$; $x$;
  execute $trava2$
drop policy if exists formacao_do_setor on public.cotacoes_precos;
create policy formacao_do_setor on public.cotacoes_precos as restrictive for all to authenticated
  using ((select public.formacao_ve_tudo()) or criado_por_pessoa_id = (select public.usuario_atual_id()) or coalesce(versao_raiz_id, id) = any((select public.formacao_familias_que_vejo())::uuid[]))
  -- Gravar: dentro de uma família que já vê, ou criando uma formação NOVA em nome próprio. Sem o "versao_raiz_id is null" qualquer pessoa criaria uma "versão" dentro da formação de
  -- outro setor e, por ter uma linha dela ali, passaria a ver a família inteira.
  with check ((select public.formacao_ve_tudo()) or coalesce(versao_raiz_id, id) = any((select public.formacao_familias_que_vejo())::uuid[])
    or (versao_raiz_id is null and criado_por_pessoa_id = (select public.usuario_atual_id())));

-- Quem criou e a marca do setor decidem quem vê: numa gravação vinda da tela (ou direto da API), só Admin e gerentes os mudam; para os outros o valor de antes fica, sem erro.
-- Roda com o direito de quem grava, de propósito: a troca de nome de um usuário e as outras funções do banco, que têm o poder do dono, continuam passando.
create or replace function public.formacao_autor_e_setor()
returns trigger language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  if current_user <> 'authenticated' or (select public.formacao_ve_tudo()) then return new; end if;
  if tg_op = 'INSERT' then new.setor := null; return new; end if;
  new.criado_por := old.criado_por; new.criado_por_pessoa_id := old.criado_por_pessoa_id; new.setor := old.setor;
  return new;
end $$;
revoke all on function public.formacao_autor_e_setor() from public, anon, authenticated;
drop trigger if exists setor_e_autor on public.cotacoes_precos;   -- o nome o põe depois de pessoa_sincronizar_ids, que acha a pessoa pelo nome
create trigger setor_e_autor before insert or update on public.cotacoes_precos for each row execute function public.formacao_autor_e_setor();

-- Propostas (valor e desconto), histórico e aprovações seguem a formação; ligar e desligar de um processo ou de uma OC, só de formação que a pessoa vê (senão ela se daria o acesso)
do $trava$
declare t text;
begin
  foreach t in array array['cotacoes_propostas', 'cotacoes_precos_log', 'cotacoes_aprovacoes'] loop
    execute format('drop policy if exists formacao_do_setor on public.%I', t);
    execute format('create policy formacao_do_setor on public.%I as restrictive for all to authenticated using ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]))
      with check ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]))', t);
  end loop;
end $trava$;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_u on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_vinculos;
create policy formacao_do_setor_i on public.cotacoes_precos_vinculos as restrictive for insert to authenticated
  with check ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));
create policy formacao_do_setor_u on public.cotacoes_precos_vinculos as restrictive for update to authenticated
  using ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]))
  with check ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));
create policy formacao_do_setor_d on public.cotacoes_precos_vinculos as restrictive for delete to authenticated
  using ((select public.formacao_ve_tudo()) or cotacao_id = any((select public.formacao_ids_que_vejo())::uuid[]));
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_ordens_compra;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_ordens_compra;
create policy formacao_do_setor_i on public.cotacoes_precos_ordens_compra as restrictive for insert to authenticated
  with check ((select public.formacao_ve_tudo()) or raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]));
create policy formacao_do_setor_d on public.cotacoes_precos_ordens_compra as restrictive for delete to authenticated
  using ((select public.formacao_ve_tudo()) or raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]));
-- Ligar duas formações entre si: só quem vê as duas; desligar, quem vê uma delas
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_relacionadas;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_relacionadas;
create policy formacao_do_setor_i on public.cotacoes_precos_relacionadas as restrictive for insert to authenticated
  with check ((select public.formacao_ve_tudo()) or (raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]) and raiz_relacionada_id = any((select public.formacao_familias_que_vejo())::uuid[])));
create policy formacao_do_setor_d on public.cotacoes_precos_relacionadas as restrictive for delete to authenticated
  using ((select public.formacao_ve_tudo()) or raiz_id = any((select public.formacao_familias_que_vejo())::uuid[]) or raiz_relacionada_id = any((select public.formacao_familias_que_vejo())::uuid[]));
$trava2$;
    perform pg_temp.entra(com); perform count(*) from public.cotacoes_precos_vinculos; t1 := clock_timestamp(); select length(json_agg(z)::text) into n from public.cotacoes_precos z; tempos := tempos || 'Comercial depois ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
    perform pg_temp.entra(fora); perform count(*) from public.cotacoes_precos_vinculos; t1 := clock_timestamp(); select length(json_agg(z)::text) into n from public.cotacoes_precos z; tempos := tempos || 'Compras depois ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
    perform pg_temp.entra(ger); perform count(*) from public.cotacoes_precos_vinculos; t1 := clock_timestamp(); select length(json_agg(z)::text) into n from public.cotacoes_precos z; tempos := tempos || 'gerente depois ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
  for u in select id, auth_id, perfil, abas, nome, false simula, 0 ord from gente where ativo and not teste
     union all select (select id from gente where auth_id = zz), zz, s, '[]'::jsonb, 'conta de teste', true, 1 from unnest(array['Admin', 'Gerente Comercial', 'Gerente de Licitações', 'Gerente Produção', 'Comercial', 'CRM', 'Licitações', 'Engenharia', 'Compras', 'Almoxarifado', 'Telecom', 'RH', 'Produção']) s order by 7, 3 loop
    pessoas := pessoas + 1;
    if u.simula then update public.auth_usuarios set perfil = u.perfil, abas_permitidas = '[]' where auth_id = zz; end if;
    select coalesce(array_agg(f.id order by f.id), '{}') into vejo from f where u.perfil = 'Admin' or u.perfil like 'Gerente%' or f.setor = pg_temp.setor(u.perfil) or exists (select 1 from f g where g.raiz = f.raiz and g.pessoa = u.id)
      or (f.setor is distinct from 'reservado' and ((pg_temp.setor(u.perfil) = 'Licitações' and f.na_licitacao) or (pg_temp.setor(u.perfil) = 'Comercial' and f.no_card)));
    select md5(coalesce(string_agg(f.id::text, ',' order by f.id), '')), count(*) into esp, n from f where viva and f.id = any(vejo);
    quadro := quadro || u.perfil || ' ' || n || case when u.simula then ' (teste)' else '' end || '; ';
    got := pg_temp.tenta(u.auth_id, 'select md5(coalesce(string_agg(id::text, '','' order by id), '''')) from public.cotacoes_precos');
    testes := testes + 1; if got is distinct from esp then falhas := falhas + 1; achados := achados || E'\n  ' || 'ver / ' || u.perfil || ': esperava ' || n || ', viu ' || pg_temp.tenta(u.auth_id, 'select count(*) from public.cotacoes_precos'); end if;
    for x in select * from (values ('cotacoes_precos_log', array['crm', 'formacao_precos', 'licitacoes', 'telecom']), ('cotacoes_propostas', array['cotacoes', 'telecom', 'crm', 'licitacoes', 'formacao_precos']), ('cotacoes_aprovacoes', array['cotacoes', 'crm'])) v(tab, abas) loop
      execute format('select count(*) from public.%I where cotacao_id = any($1)', x.tab) into n using vejo; if not (u.perfil = 'Admin' or jsonb_array_length(u.abas) = 0 or u.abas ?| x.abas) then n := 0; end if;
      if u.perfil = 'Admin' or u.perfil like 'Gerente%' then execute format('select count(*) from public.%I', x.tab) into total; if n > 0 then n := total; end if; end if;
      got := pg_temp.tenta(u.auth_id, format('select count(*) from public.%I', x.tab)); testes := testes + 1; if got <> n::text then falhas := falhas + 1; achados := achados || E'\n  ' || x.tab || ' / ' || u.perfil || ': esperava ' || n || ', viu ' || got; end if;
    end loop;
    -- os vínculos continuam lidos por todos: é por eles que a tela sabe que existe
    testes := testes + 1; if pg_temp.tenta(u.auth_id, 'select count(*) from public.cotacoes_precos_vinculos') <> (select count(*) from public.cotacoes_precos_vinculos where not cotacao_excluida)::text then falhas := falhas + 1; achados := achados || E'\n  ' || 'vínculos / ' || u.perfil; end if;
    -- quem vê altera; quem não vê não altera, não cria versão dentro, não liga nem desliga
    select f.id into k from f where viva and f.id = any(vejo) order by f.id limit 1; select f.id into mostra from f where viva and not f.id = any(vejo) and f.id = f.raiz order by f.id limit 1;
    if k is not null then got := pg_temp.tenta(u.auth_id, format('update public.cotacoes_precos set nome = nome where id = %L', k)); testes := testes + 1; if got <> 'ok:1' then falhas := falhas + 1; achados := achados || E'\n  ' || 'alterar a que vê / ' || u.perfil || ': ' || got; end if; end if;
    -- quem criou e o setor marcado só o Admin e os gerentes mudam
    if k is not null then
      got := pg_temp.tenta(u.auth_id, format('do $c$ declare a text; b text; begin select concat_ws(''|'', criado_por, criado_por_pessoa_id, setor) into a from public.cotacoes_precos where id = %L; update public.cotacoes_precos set criado_por = ''ZZTESTE de outro'', setor = ''Compras'' where id = %L; select concat_ws(''|'', criado_por, criado_por_pessoa_id, setor) into b from public.cotacoes_precos where id = %L; if a is distinct from b then raise exception ''mudou'' using errcode = ''ZZ001''; end if; end $c$', k, k, k));
      testes := testes + 1; if (got = 'ERRO ZZ001') is distinct from (u.perfil = 'Admin' or u.perfil like 'Gerente%') then falhas := falhas + 1; achados := achados || E'\n  ' || 'trocar autor e setor / ' || u.perfil || ': ' || got; end if;
    end if;
    if mostra is not null then
      got := pg_temp.tenta(u.auth_id, format('update public.cotacoes_precos set nome = nome where id = %L', mostra)); testes := testes + 1; if got <> 'ok:0' then falhas := falhas + 1; achados := achados || E'\n  ' || 'alterar a que não vê / ' || u.perfil || ': ' || got; end if;
      got := pg_temp.tenta(u.auth_id, format('insert into public.cotacoes_precos (nome, criado_por, criado_por_pessoa_id, numero_cotacao, versao_raiz_id) select ''ZZTESTE'', nome, id, ''ZZTESTE'', %L from public.auth_usuarios_eu', mostra));
      testes := testes + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  ' || 'criar versão na que não vê / ' || u.perfil || ': ' || got; end if;
      got := pg_temp.tenta(u.auth_id, format('insert into public.cotacoes_precos_vinculos (cotacao_id, tipo, processo_id) values (%L, ''crm'', %L)', mostra, gen_random_uuid())); testes := testes + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  ' || 'ligar a que não vê / ' || u.perfil || ': ' || got; end if;
      got := pg_temp.tenta(u.auth_id, format('delete from public.cotacoes_precos_vinculos where cotacao_id = %L', mostra)); testes := testes + 1; if got <> 'ok:0' then falhas := falhas + 1; achados := achados || E'\n  ' || 'desligar a que não vê / ' || u.perfil || ': ' || got; end if;
      got := pg_temp.tenta(u.auth_id, format('insert into public.cotacoes_propostas (cotacao_id) values (%L)', mostra)); testes := testes + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  ' || 'proposta na que não vê / ' || u.perfil || ': ' || got; end if;
    end if;
    -- criar uma formação nova devolve a linha, já com o setor de origem, como a tela faz
    got := pg_temp.tenta(u.auth_id, 'select public.zz_cria()'); testes := testes + 1; if got is distinct from pg_temp.setor(u.perfil) then falhas := falhas + 1; achados := achados || E'\n  ' || 'criar / ' || u.perfil || ': ' || got; end if;
  end loop;
  begin
  -- [funções sem preço]
  for x in select 'itens da licitação' caso, format('select coalesce(string_agg(distinct k, '' ''), '''') || '' / '' || jsonb_array_length(public.formacao_itens_da_venda(null, %L)) from jsonb_array_elements(public.formacao_itens_da_venda(null, %L)) e, jsonb_object_keys(e || coalesce(e -> ''itens'' -> 0, ''{}'') || coalesce(e -> ''parametros_globais'', ''{}'')) k', p, p) q, (select count(*) from public.cotacoes_precos c where c.excluida_em is null and (c.licitacao_id = p or exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = c.id and v.tipo = 'licitacao' and v.processo_id = p))) quantas from (select processo_id p from public.cotacoes_precos_vinculos where tipo = 'licitacao' and not cotacao_excluida order by 1 limit 3) z
    union all select 'itens do card', format('select coalesce(string_agg(distinct k, '' ''), '''') || '' / '' || jsonb_array_length(public.formacao_itens_da_venda(%L, null)) from jsonb_array_elements(public.formacao_itens_da_venda(%L, null)) e, jsonb_object_keys(e || coalesce(e -> ''itens'' -> 0, ''{}'') || coalesce(e -> ''parametros_globais'', ''{}'')) k', p, p), (select count(*) from public.cotacoes_precos c where c.excluida_em is null and (c.crm_oportunidade_id = p or exists (select 1 from public.cotacoes_precos_vinculos v where v.cotacao_id = c.id and v.tipo = 'crm' and v.processo_id = p))) from (select processo_id p from public.cotacoes_precos_vinculos where tipo = 'crm' and not cotacao_excluida order by 1 limit 3) z loop
    got := pg_temp.tenta(fora, x.q); testes := testes + 1; if got !~ (' / ' || x.quantas || '$') or got ~* 'custo|markup|difal|preco|valor|fornecedor|imposto|_pct' then falhas := falhas + 1; achados := achados || E'\n  ' || x.caso || ', pessoa do Compras: ' || got || ', esperava ' || x.quantas; end if;
  end loop;
  got := pg_temp.tenta(fora, format('select string_agg(distinct k, '' '' order by k) from jsonb_array_elements(public.formacao_fichas(array[%L]::uuid[], true)) e, jsonb_object_keys(e) k', (select id from f where viva and id = raiz order by id limit 1)));
  testes := testes + 1; if got is distinct from 'criado_em criado_por id nome numero_cotacao orgao_cliente status vencedora versao versao_raiz_id' then falhas := falhas + 1; achados := achados || E'\n  ' || 'ficha: ' || got; end if;
  got := pg_temp.tenta(fora, 'select public.formacao_renomear_categoria(''zz'', ''zz2'')::text'); testes := testes + 1; if got <> 'ERRO P0001' then falhas := falhas + 1; achados := achados || E'\n  ' || 'Compras renomeia categoria: ' || got; end if;
  got := pg_temp.tenta(com, 'select public.formacao_renomear_categoria(''zz-nenhuma'', ''zz2'')::text'); testes := testes + 1; if got <> '0' then falhas := falhas + 1; achados := achados || E'\n  ' || 'Comercial renomeia categoria: ' || got; end if;
  for x in select unnest(array['formacao_ve_tudo()', 'formacao_familias_que_vejo()', 'formacao_ids_que_vejo()', 'formacao_fichas(null)', 'formacao_buscar(''zz'')', 'formacao_que_usam_kit(''zz'')', 'formacao_itens_da_venda()', 'formacao_setor_de_origem()']) q loop
    got := pg_temp.tenta(null, 'select public.' || x.q || '::text'); testes := testes + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  ' || 'chave pública chama ' || x.q || ': ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em funções sem preço: ' || sqlerrm; end;
  begin
  -- [quem está fora]
  if inativo is not null then got := pg_temp.tenta(inativo, 'select count(*) from public.cotacoes_precos'); testes := testes + 1; if got <> '0' then falhas := falhas + 1; achados := achados || E'\n  ' || 'inativo vê ' || got; end if; end if;
  got := pg_temp.tenta(null, 'select count(*) from public.cotacoes_precos'); testes := testes + 1; if got not in ('0', 'ERRO 42501') then falhas := falhas + 1; achados := achados || E'\n  ' || 'chave pública vê ' || got; end if;
  got := pg_temp.tenta(adm, 'select count(*) from public.cotacoes_precos', 'zzteste-6e'); testes := testes + 1; if got <> '0' then falhas := falhas + 1; achados := achados || E'\n  ' || 'Admin vendo como pessoa do Compras vê ' || got; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em quem está fora: ' || sqlerrm; end;
  begin
  -- [texto das regras]
  select string_agg(tablename || ' ' || policyname, ', ') into got from pg_policies where schemaname = 'public' and policyname like 'formacao_do_setor%' and (permissive <> 'RESTRICTIVE' or roles::text <> '{authenticated}'
    or regexp_replace(coalesce(qual, '') || coalesce(with_check, ''), 'SELECT (public\.)?(formacao_ve_tudo|formacao_familias_que_vejo|formacao_ids_que_vejo|usuario_atual_id)\(', '', 'g') ~ '(formacao_ve_tudo|formacao_familias_que_vejo|formacao_ids_que_vejo|usuario_atual_id)\(');
  testes := testes + 1; if got is not null then falhas := falhas + 1; achados := achados || E'\n  ' || 'regra fora do esperado: ' || got; end if;
  select count(*) into n from pg_policies where schemaname = 'public' and policyname like 'formacao_do_setor%'; testes := testes + 1; if n <> 11 then falhas := falhas + 1; achados := achados || E'\n  ' || 'regras da onda: ' || n || ', esperava 11'; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em texto das regras: ' || sqlerrm; end;
  execute $desfaz$
drop policy if exists formacao_do_setor on public.cotacoes_precos;
drop policy if exists formacao_do_setor on public.cotacoes_propostas;
drop policy if exists formacao_do_setor on public.cotacoes_precos_log;
drop policy if exists formacao_do_setor on public.cotacoes_aprovacoes;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_u on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_vinculos;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_ordens_compra;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_ordens_compra;
drop policy if exists formacao_do_setor_i on public.cotacoes_precos_relacionadas;
drop policy if exists formacao_do_setor_d on public.cotacoes_precos_relacionadas;
drop trigger if exists setor_e_autor on public.cotacoes_precos;
drop function if exists public.formacao_autor_e_setor();
$desfaz$;
  testes := testes + 1; if pg_temp.regras(tabs) is distinct from antes_regras then falhas := falhas + 1; achados := achados || E'\n  ' || 'desfazer a trava não devolveu as regras de antes'; end if;
  raise exception E'ENSAIO DA ONDA 6e: % pessoas, % conferências, % falhas% \nquem vê quantas: %\ntempos: %total % s', pessoas, testes, falhas, achados, quadro, tempos, round(extract(epoch from clock_timestamp() - t0)::numeric, 1);
end $ensaio$;
