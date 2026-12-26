-- Etapa 17, onda 6e, parte 1 de 2 (25/12/2026, pedido do Matheus Spinelli): as PEÇAS da regra "quem vê cada formação de preços".
-- APLICADA em 25/12/2026, com o OK dele. Ordem: parte 1 no banco → publicar as telas → parte 2 (a trava).
-- Esta parte NÃO muda o que ninguém vê: cria a coluna do setor de origem e as funções que as telas passam a usar.
-- Regra (07/12/2026 e 25/12/2026):
--   * cada pessoa vê as formações dela e as do seu setor; Admin e perfis "Gerente ..." veem todas; quem vê também altera;
--   * o setor é o de quem criou a PRIMEIRA versão, no dia em que criou (`setor_origem`): quem muda de setor continua vendo as suas, e o setor antigo não perde nenhuma;
--   * a criada por um Admin fica só para Admin e gerentes; na tela de Cotações dá para marcar outro setor, ou "reservada" (Admin, gerentes e quem criou);
--   * quem trabalha o processo também vê: ligada a uma licitação, o setor Licitações; ligada a um card do CRM, o Comercial (inclusive a de Admin; a "reservada" não abre pela ligação);
--   * quem não vê fica sabendo que existe, sem preço. Lançar a OP, o dossiê, a ata e a compra usam os itens e os nomes por função, que nunca devolve custo, markup nem preço.
-- Desfazer: etapa17_onda6e1_formacao_pecas_reverter.sql (só com as telas de volta à versão anterior).
set local lock_timeout = '3s';

-- ── 1. O setor de origem ──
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
