-- ─────────────────────────────────────────────────────────────────────────────
-- SAÍDA CONJUNTA DE OPs DE ENVIO (pedido do Matheus Spinelli em 11/12/2026)
--
-- O Comercial pede que duas ou mais OPs de envio de material saiam NO MESMO DIA. Não é o mesmo pacote nem o mesmo
-- frete (cada OP segue com a sua embalagem e o seu pedido de frete): é só a garantia de que nenhuma sai antes das outras.
--
-- Decidido com o Matheus (11/12/2026):
--   1. Só o mesmo dia, sem data: o Comercial diz "estas saem juntas"; a Logística registra a saída do grupo quando todas
--      estiverem prontas, e todas saem naquele dia.
--   2. FOB também entra: a OP FOB embalada fica esperando as outras e é liberada junto com o grupo.
--   3. Quem pede, tira uma OP e desfaz: o Comercial, os gerentes e o Admin (tirar e desfazer sempre com motivo).
--      A Logística vê o grupo e o que falta, mas não desfaz.
--   4. Remessa parcial não entra: a OP em saída conjunta sai inteira, numa embalagem só; OP que já registrou remessa não entra.
--
-- Como fica no banco:
--   • op_saidas_conjuntas: o grupo (SC-00001), com a situação (aberta, saiu, desfeita), quem fez o quê e o histórico.
--   • oples.saida_conjunta_id: a ligação VIVA da OP com o grupo ABERTO (some quando o grupo sai ou é desfeito; o grupo guarda
--     em `ops` todas as OPs que passaram por ele). oples.saida_conjunta_pronta_em: a OP FOB já embalada, esperando o grupo.
--   • O frete da OP do grupo, quando a transportadora é escolhida (e aprovada), fica "Pronto para Sair" em vez de "Em Trânsito".
--   • Travas: o frete da OP do grupo não vai a "Em Trânsito", a OP do grupo não segue para a liberação comercial e a OP do
--     grupo não registra remessa, a não ser pelas funções daqui (marca de sessão `acn.saida_conjunta`).
--   • Só as funções gravam o grupo (a tabela não tem política de gravação).
-- Erros SC000 a SC021, em português.
-- 'Aguardando Embalagem' entra junto com 'Aguardando Almox' (a Venda para Envio em lote passa por ela antes de embalar; achado ao ligar as telas, 11/12/2026).
-- Aplicado em produção em 11/12/2026 (antes das telas: só acrescenta; nenhuma OP nem frete existente foi mexido). Teste em op_saida_conjunta_teste.sql
-- (37 conferências, tudo desfeito; depois dele, se a tabela estiver vazia: select setval('public.op_saida_conjunta_seq', 1, false)).
-- ─────────────────────────────────────────────────────────────────────────────
set local lock_timeout = '3s';

create sequence if not exists public.op_saida_conjunta_seq;

create table if not exists public.op_saidas_conjuntas (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('SC-' || lpad(nextval('public.op_saida_conjunta_seq')::text, 5, '0')),
  situacao text not null default 'aberta' check (situacao in ('aberta', 'saiu', 'desfeita')),
  ops uuid[] not null default '{}',           -- todas as OPs que já estiveram no grupo (a ligação viva é oples.saida_conjunta_id)
  observacao text,
  criado_em timestamptz not null default now(),
  criado_por text,
  saiu_em timestamptz,
  saiu_por text,
  desfeita_em timestamptz,
  desfeita_por text,
  desfeita_motivo text,
  historico jsonb not null default '[]'::jsonb,
  atualizado_em timestamptz not null default now()
);
comment on table public.op_saidas_conjuntas is 'Saída conjunta: OPs de envio que saem no mesmo dia (pedido do Matheus em 11/12/2026). Só as funções op_saida_conjunta_* gravam.';

alter table public.op_saidas_conjuntas enable row level security;
drop policy if exists etapa17_le on public.op_saidas_conjuntas;
create policy etapa17_le on public.op_saidas_conjuntas for select to authenticated using ((select public.esta_logado()));
revoke all on public.op_saidas_conjuntas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.op_saidas_conjuntas from authenticated;
grant select on public.op_saidas_conjuntas to authenticated;
revoke all on sequence public.op_saida_conjunta_seq from anon, public, authenticated;

alter table public.oples add column if not exists saida_conjunta_id uuid references public.op_saidas_conjuntas(id) on delete set null;
alter table public.oples add column if not exists saida_conjunta_pronta_em timestamptz;
comment on column public.oples.saida_conjunta_id is 'Saída conjunta ABERTA em que a OP está (11/12/2026). Só as funções op_saida_conjunta_* mudam.';
comment on column public.oples.saida_conjunta_pronta_em is 'OP FOB da saída conjunta já embalada, esperando o grupo (11/12/2026).';
create index if not exists oples_saida_conjunta_idx on public.oples (saida_conjunta_id) where saida_conjunta_id is not null;

-- ═══ QUEM PODE ═══════════════════════════════════════════════════════════════
-- Pedir, incluir, tirar e desfazer: o Comercial, os gerentes e o Admin (a mesma turma que pausa a OP).
create or replace function public.op_saida_conjunta_pode_pedir() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
    and (u.perfil = 'Admin' or u.perfil ilike 'gerente%' or u.perfil in ('Comercial', 'CRM', 'Licitações', 'Licitacoes')));
$$;
-- Registrar a saída do grupo: a Logística, os gerentes e o Admin.
create or replace function public.op_saida_conjunta_pode_registrar() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
    and (u.perfil = 'Admin' or u.perfil ilike 'gerente%'))
    or (select public.tem_alguma_aba(array['logistica']));
$$;

-- Quem fez (com "(vendo como X)" quando o Admin está vendo como outra pessoa), como na pausa da OP.
create or replace function public.op_saida_conjunta_autor() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare autor text; visto text;
begin
  select u.nome into autor from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select u.nome into visto from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1;
  if visto is distinct from autor then autor := coalesce(autor, '') || ' (vendo como ' || coalesce(visto, '') || ')'; end if;
  return coalesce(autor, 'Sistema');
end $$;

-- ═══ AS REGRAS ═══════════════════════════════════════════════════════════════
-- Os fluxos que entram: os que o Almoxarifado embala e despacha (Envio de material e Envio para adaptação de terceiro).
-- A Venda para Envio vale como Envio de material (fluxoEfetivo, FluxoEntrega.ts).
create or replace function public.op_saida_conjunta_fluxo(p_op public.oples) returns text
language sql immutable set search_path = public, pg_temp as $$
  select case when p_op.tipo_projeto = 'Venda para Envio' then 'envio_material' else coalesce(p_op.fluxo_entrega, '') end;
$$;

-- Por que a OP não pode entrar numa saída conjunta agora; nulo = pode.
create or replace function public.op_saida_conjunta_motivo(p_op public.oples) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when p_op.excluida_em is not null then 'a OP foi excluída'
    when coalesce(p_op.status_geral, '') in ('Cancelado', 'Cancelada') then 'a OP está cancelada'
    when p_op.saida_conjunta_id is not null then 'a OP já está em outra saída conjunta'
    when public.op_saida_conjunta_fluxo(p_op) not in ('envio_material', 'envio_adaptacao_terceiro') then 'a OP não é de envio de material'
    when coalesce(p_op.status_geral, '') not in ('Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Cotacao Frete')
      then 'a OP já passou do ponto em que se junta a outras (' || coalesce(p_op.status_geral, 'sem etapa') || ')'
    when exists (select 1 from public.op_remessas r where r.opl_id = p_op.id and not coalesce(r.cancelada, false))
      then 'a OP já registrou remessa (envio em partes); a OP da saída conjunta sai inteira'
    when exists (select 1 from public.pcp_fretes f where f.vinculo_id = p_op.id and f.vinculo_tipo in ('op_os', 'opl') and f.status in ('Em Trânsito', 'Entregue'))
      then 'o frete da OP já saiu'
  end;
$$;

-- Onde a OP está dentro do grupo. A tela (SaidaConjunta.ts) só traduz o estado em texto: quem decide é esta função.
--   fora          = cancelada ou excluída: não segura o grupo
--   pausada       = pausada pelo Comercial: segura o grupo
--   seguiu        = já passou da saída (não deveria acontecer; não segura o grupo)
--   falta_embalar = ainda não foi embalada
--   falta_frete   = embalada (CIF), mas o frete ainda não está pronto (sem frete, em cotação ou em aprovação)
--   pronta        = FOB embalada, ou CIF com todos os fretes "Pronto para Sair"
create or replace function public.op_saida_conjunta_estado(p_op public.oples) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when p_op.excluida_em is not null or coalesce(p_op.status_geral, '') in ('Cancelado', 'Cancelada') then 'fora'
    when p_op.pausa_comercial_em is not null then 'pausada'
    when coalesce(p_op.status_geral, '') not in ('Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Cotacao Frete') then 'seguiu'
    when p_op.status_geral in ('Aguardando Almox', 'Aguardando Embalagem') then case when p_op.saida_conjunta_pronta_em is not null then 'pronta' else 'falta_embalar' end
    when p_op.status_geral = 'Aguardando Cotacao Frete' then
      case
        when not exists (select 1 from public.pcp_fretes f where f.vinculo_id = p_op.id and f.vinculo_tipo in ('op_os', 'opl')
                           and coalesce(f.direcao, 'outbound') = 'outbound' and coalesce(f.status, 'Cotação') <> 'Cancelado') then 'falta_frete'
        when exists (select 1 from public.pcp_fretes f where f.vinculo_id = p_op.id and f.vinculo_tipo in ('op_os', 'opl')
                       and coalesce(f.direcao, 'outbound') = 'outbound' and coalesce(f.status, 'Cotação') in ('Cotação', 'Aguardando Aprovação')) then 'falta_frete'
        else 'pronta'
      end
    else 'falta_embalar'
  end;
$$;

-- Para onde a OP vai quando sai: a MESMA conta de statusDeLiberacaoComercial (FluxoEntrega.ts).
create or replace function public.op_saida_conjunta_destino(p_op public.oples) returns text
language sql immutable set search_path = public, pg_temp as $$
  select case
    when p_op.tipo_projeto = 'Garantia' then case when p_op.data_emissao_nf is not null then 'Faturado e Disponivel para Entrega' else 'Aguarda Emissao NF' end
    when p_op.fat_antecipado_em is null then 'Aguardando Liberacao Comercial'
    when p_op.data_emissao_nf is not null then 'Faturado e Disponivel para Entrega'
    else 'Aguarda Emissao NF'
  end;
$$;

-- ═══ AS TRAVAS ═══════════════════════════════════════════════════════════════
-- A OP do grupo não segue para a liberação comercial sozinha, e a ligação com o grupo só muda pelas funções daqui.
create or replace function public.oples_segurar_saida_conjunta() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare g text;
begin
  if coalesce(current_setting('acn.saida_conjunta', true), '') = '1' then return new; end if;
  if new.saida_conjunta_id is distinct from old.saida_conjunta_id or new.saida_conjunta_pronta_em is distinct from old.saida_conjunta_pronta_em then
    raise exception 'A saída conjunta da OP só se muda pela janela da saída conjunta.' using errcode = 'SC010';
  end if;
  if old.saida_conjunta_id is not null and new.status_geral is distinct from old.status_geral
     and coalesce(new.status_geral, '') in ('Aguardando Liberacao Comercial', 'Aguarda Emissao NF', 'Faturado e Disponivel para Entrega', 'Faturado') then
    select numero into g from public.op_saidas_conjuntas where id = old.saida_conjunta_id;
    raise exception 'A OP % sai no mesmo dia que outras OPs (saída conjunta %): ela só segue quando o grupo inteiro sair, e quem registra a saída do grupo é a Logística.', old.opl, coalesce(g, '') using errcode = 'SC011';
  end if;
  return new;
end $$;
revoke all on function public.oples_segurar_saida_conjunta() from public, anon, authenticated;
drop trigger if exists oples_segurar_saida_conjunta on public.oples;
create trigger oples_segurar_saida_conjunta before update on public.oples for each row
  when (old.saida_conjunta_id is not null or new.saida_conjunta_id is not null or old.saida_conjunta_pronta_em is not null or new.saida_conjunta_pronta_em is not null)
  execute function public.oples_segurar_saida_conjunta();

-- O frete da OP do grupo não sai sozinho: fica "Pronto para Sair" até a Logística registrar a saída do grupo.
create or replace function public.frete_segurar_saida_conjunta() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare o record;
begin
  if coalesce(current_setting('acn.saida_conjunta', true), '') = '1' then return new; end if;
  if coalesce(new.vinculo_tipo, '') not in ('op_os', 'opl') or new.vinculo_id is null then return new; end if;
  select op.opl, op.saida_conjunta_id, sc.numero into o
    from public.oples op left join public.op_saidas_conjuntas sc on sc.id = op.saida_conjunta_id where op.id = new.vinculo_id;
  if o.saida_conjunta_id is null then return new; end if;
  raise exception 'O frete da OP % sai junto com o grupo % (saída conjunta): ele fica "Pronto para sair" e só sai quando a Logística registrar a saída do grupo.', o.opl, coalesce(o.numero, '') using errcode = 'SC012';
end $$;
revoke all on function public.frete_segurar_saida_conjunta() from public, anon, authenticated;
drop trigger if exists frete_segurar_saida_conjunta on public.pcp_fretes;
create trigger frete_segurar_saida_conjunta before update of status on public.pcp_fretes for each row
  when (new.status = 'Em Trânsito' and old.status is distinct from 'Em Trânsito')
  execute function public.frete_segurar_saida_conjunta();

-- A OP do grupo sai inteira: não registra remessa (envio em partes).
create or replace function public.remessa_segurar_saida_conjunta() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare o record;
begin
  select op.opl, sc.numero into o from public.oples op join public.op_saidas_conjuntas sc on sc.id = op.saida_conjunta_id where op.id = new.opl_id;
  if found then
    raise exception 'A OP % está na saída conjunta %: ela sai inteira, numa embalagem só (sem remessa parcial). Para enviar em partes, o Comercial tira a OP do grupo antes.', o.opl, o.numero using errcode = 'SC013';
  end if;
  return new;
end $$;
revoke all on function public.remessa_segurar_saida_conjunta() from public, anon, authenticated;
drop trigger if exists remessa_segurar_saida_conjunta on public.op_remessas;
create trigger remessa_segurar_saida_conjunta before insert on public.op_remessas for each row
  execute function public.remessa_segurar_saida_conjunta();

-- ═══ AJUDANTES INTERNOS ══════════════════════════════════════════════════════
-- Registra uma linha no histórico da OP e o recado no andamento dela.
create or replace function public.op_saida_conjunta_registrar_na_op(p_op public.oples, p_evento text, p_status_novo text, p_autor text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  values (p_op.id, p_op.opl, 'Logística', p_evento, p_op.status_geral, coalesce(p_status_novo, p_op.status_geral), p_autor, now());
  insert into public.op_acompanhamentos (referencia_id, referencia_tipo, referencia_desc, setor, texto, usuario_id, usuario_nome, criado_em)
  values (p_op.opl, 'op', 'OP ' || p_op.opl, 'Logística', p_evento, coalesce(public.usuario_atual_id()::text, ''), p_autor, now());
end $$;
revoke all on function public.op_saida_conjunta_registrar_na_op(public.oples, text, text, text) from public, anon, authenticated;

-- A OP sai do grupo (tirada, grupo desfeito). A FOB que já estava embalada esperando segue para a liberação comercial na hora
-- (não tem frete a esperar); a CIF continua como está: se o frete dela ficou "Pronto para sair", a Logística registra a saída dele.
-- Quem chama já ligou a marca de sessão.
create or replace function public.op_saida_conjunta_soltar(p_op public.oples, p_numero text, p_autor text, p_porque text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare destino text := null;
begin
  if p_op.status_geral in ('Aguardando Almox', 'Aguardando Embalagem') and p_op.saida_conjunta_pronta_em is not null and p_op.pausa_comercial_em is null then
    destino := public.op_saida_conjunta_destino(p_op);
  end if;
  update public.oples set saida_conjunta_id = null, saida_conjunta_pronta_em = null,
    status_geral = coalesce(destino, status_geral)
  where id = p_op.id;
  perform public.op_saida_conjunta_registrar_na_op(p_op,
    'Saiu da saída conjunta ' || p_numero || ' (' || p_porque || ')'
      || case when destino is not null then '. Já estava embalada (frete do cliente): segue para ' || case when destino = 'Aguardando Liberacao Comercial' then 'a liberação comercial' else 'o Fiscal' end || '.' else '.' end,
    destino, p_autor);
  return destino;
end $$;
revoke all on function public.op_saida_conjunta_soltar(public.oples, text, text, text) from public, anon, authenticated;

-- ═══ LER ═════════════════════════════════════════════════════════════════════
-- Os grupos abertos (sem argumento), os pedidos (p_ids) ou o da OP (p_op: o aberto em que ela está, senão o mais recente por que ela passou).
-- Cada OP vem com o estado (a conta é op_saida_conjunta_estado) e os fretes de saída, sem valores.
create or replace function public.op_saidas_conjuntas_ler(p_ids uuid[] default null, p_op uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r jsonb;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema para ver as saídas conjuntas.' using errcode = 'SC000'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', g.id, 'numero', g.numero, 'situacao', g.situacao, 'observacao', g.observacao,
      'criado_em', g.criado_em, 'criado_por', g.criado_por, 'saiu_em', g.saiu_em, 'saiu_por', g.saiu_por,
      'desfeita_em', g.desfeita_em, 'desfeita_por', g.desfeita_por, 'desfeita_motivo', g.desfeita_motivo,
      'historico', g.historico, 'atualizado_em', g.atualizado_em,
      'membros', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'id', o.id, 'opl', o.opl, 'cliente_nome', o.cliente_nome, 'status_geral', o.status_geral,
            'frete_responsavel', o.frete_responsavel, 'destino_cidade', o.destino_cidade, 'destino_uf', o.destino_uf,
            'pronta_em', o.saida_conjunta_pronta_em, 'no_grupo', o.saida_conjunta_id is not distinct from g.id,
            'pausa_motivo', o.pausa_comercial_motivo, 'excluida', o.excluida_em is not null,
            'estado', public.op_saida_conjunta_estado(o),
            'fretes', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'status', f.status, 'transportadora', f.transportadora) order by f.criado_em), '[]'::jsonb)
                         from public.pcp_fretes f where f.vinculo_id = o.id and f.vinculo_tipo in ('op_os', 'opl')
                           and coalesce(f.direcao, 'outbound') = 'outbound' and coalesce(f.status, 'Cotação') <> 'Cancelado')
          ) order by o.opl), '[]'::jsonb)
        from public.oples o where o.id = any(g.ops))
    ) order by g.criado_em desc), '[]'::jsonb)
  into r
  from public.op_saidas_conjuntas g
  where case
    when p_op is not null then g.id = coalesce(
      (select o.saida_conjunta_id from public.oples o where o.id = p_op),
      (select g2.id from public.op_saidas_conjuntas g2 where p_op = any(g2.ops) order by g2.criado_em desc limit 1))
    when p_ids is not null then g.id = any(p_ids)
    else g.situacao = 'aberta' end;
  return r;
end $$;

-- As OPs que podem entrar numa saída conjunta agora (para a janela do Comercial escolher).
create or replace function public.op_saida_conjunta_candidatas() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r jsonb;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = 'SC000'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'opl', o.opl, 'cliente_nome', o.cliente_nome, 'status_geral', o.status_geral, 'frete_responsavel', o.frete_responsavel,
      'destino_cidade', o.destino_cidade, 'destino_uf', o.destino_uf, 'data_prevista_entrega', o.data_prevista_entrega,
      'tipo_projeto', o.tipo_projeto, 'fluxo_entrega', o.fluxo_entrega) order by o.opl), '[]'::jsonb)
  into r
  from public.oples o
  where o.excluida_em is null and o.saida_conjunta_id is null
    and o.status_geral in ('Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Cotacao Frete')
    and public.op_saida_conjunta_fluxo(o) in ('envio_material', 'envio_adaptacao_terceiro')
    and public.op_saida_conjunta_motivo(o) is null;
  return r;
end $$;

-- ═══ GRAVAR ══════════════════════════════════════════════════════════════════
-- Pedir: junta de 2 a 30 OPs num grupo novo. Tudo ou nada.
create or replace function public.op_saida_conjunta_criar(p_ops uuid[], p_observacao text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare autor text; g public.op_saidas_conjuntas; o public.oples; porque text; recusas text := ''; n int := 0; nomes text;
begin
  if not public.op_saida_conjunta_pode_pedir() then raise exception 'Só o Comercial, os gerentes e o Admin pedem a saída conjunta.' using errcode = 'SC000'; end if;
  select array_agg(distinct x) into p_ops from unnest(coalesce(p_ops, '{}')) x where x is not null;
  if coalesce(array_length(p_ops, 1), 0) not between 2 and 30 then raise exception 'Escolha de 2 a 30 OPs para sair no mesmo dia.' using errcode = 'SC001'; end if;
  autor := public.op_saida_conjunta_autor();
  for o in select * from public.oples where id = any(p_ops) order by opl for update loop
    n := n + 1;
    porque := public.op_saida_conjunta_motivo(o);
    if porque is not null then recusas := recusas || case when recusas = '' then '' else '; ' end || o.opl || ': ' || porque; end if;
  end loop;
  if recusas <> '' then raise exception 'Nada foi feito. %', recusas using errcode = 'SC002'; end if;
  if n <> array_length(p_ops, 1) then raise exception 'Alguma das OPs escolhidas não foi encontrada (pode ter sido excluída). Feche a janela e escolha de novo.' using errcode = 'SC003'; end if;
  select string_agg(opl, ', ' order by opl) into nomes from public.oples where id = any(p_ops);
  insert into public.op_saidas_conjuntas (ops, observacao, criado_por, historico)
  values (p_ops, nullif(btrim(coalesce(p_observacao, '')), ''), autor,
    jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'pediu', 'texto', 'Pediu a saída no mesmo dia de ' || nomes || '.')))
  returning * into g;
  perform set_config('acn.saida_conjunta', '1', true);
  update public.oples set saida_conjunta_id = g.id, saida_conjunta_pronta_em = null where id = any(p_ops);
  for o in select * from public.oples where id = any(p_ops) order by opl loop
    perform public.op_saida_conjunta_registrar_na_op(o, 'Saída conjunta ' || g.numero || ': esta OP sai no mesmo dia que '
      || (select string_agg(x.opl, ', ' order by x.opl) from public.oples x where x.id = any(p_ops) and x.id <> o.id)
      || '. Cada uma com a sua embalagem e o seu frete; a Logística registra a saída do grupo quando todas estiverem prontas.', null, autor);
  end loop;
  perform set_config('acn.saida_conjunta', '', true);
  return jsonb_build_object('id', g.id, 'numero', g.numero);
end $$;

-- Incluir OPs num grupo aberto. Tudo ou nada.
create or replace function public.op_saida_conjunta_incluir(p_grupo uuid, p_ops uuid[]) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare autor text; g public.op_saidas_conjuntas; o public.oples; porque text; recusas text := ''; n int := 0; total int; nomes text;
begin
  if not public.op_saida_conjunta_pode_pedir() then raise exception 'Só o Comercial, os gerentes e o Admin mexem na saída conjunta.' using errcode = 'SC000'; end if;
  select * into g from public.op_saidas_conjuntas where id = p_grupo for update;
  if not found or g.situacao <> 'aberta' then raise exception 'Esta saída conjunta não está mais aberta (já saiu ou foi desfeita). Feche a janela e veja de novo.' using errcode = 'SC005'; end if;
  select array_agg(distinct x) into p_ops from unnest(coalesce(p_ops, '{}')) x where x is not null;
  if coalesce(array_length(p_ops, 1), 0) = 0 then raise exception 'Escolha ao menos uma OP para incluir.' using errcode = 'SC001'; end if;
  select count(*) into total from public.oples where saida_conjunta_id = g.id;
  if total + array_length(p_ops, 1) > 30 then raise exception 'Uma saída conjunta tem no máximo 30 OPs.' using errcode = 'SC001'; end if;
  autor := public.op_saida_conjunta_autor();
  for o in select * from public.oples where id = any(p_ops) order by opl for update loop
    n := n + 1;
    porque := public.op_saida_conjunta_motivo(o);
    if porque is not null then recusas := recusas || case when recusas = '' then '' else '; ' end || o.opl || ': ' || porque; end if;
  end loop;
  if recusas <> '' then raise exception 'Nada foi feito. %', recusas using errcode = 'SC002'; end if;
  if n <> array_length(p_ops, 1) then raise exception 'Alguma das OPs escolhidas não foi encontrada (pode ter sido excluída). Feche a janela e escolha de novo.' using errcode = 'SC003'; end if;
  select string_agg(opl, ', ' order by opl) into nomes from public.oples where id = any(p_ops);
  perform set_config('acn.saida_conjunta', '1', true);
  update public.oples set saida_conjunta_id = g.id, saida_conjunta_pronta_em = null where id = any(p_ops);
  for o in select * from public.oples where id = any(p_ops) order by opl loop
    perform public.op_saida_conjunta_registrar_na_op(o, 'Entrou na saída conjunta ' || g.numero || ': sai no mesmo dia que as outras OPs do grupo.', null, autor);
  end loop;
  perform set_config('acn.saida_conjunta', '', true);
  update public.op_saidas_conjuntas set
    ops = (select array_agg(distinct x) from unnest(ops || p_ops) x),
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'incluiu', 'texto', 'Incluiu ' || nomes || '.')),
    atualizado_em = now()
  where id = g.id;
  return jsonb_build_object('id', g.id, 'numero', g.numero);
end $$;

-- Tirar uma OP do grupo, com motivo. Se sobrar só uma OP, o grupo é desfeito (uma saída conjunta precisa de duas ou mais).
create or replace function public.op_saida_conjunta_tirar(p_grupo uuid, p_op uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare autor text; g public.op_saidas_conjuntas; o public.oples; resto int; liberadas text[] := '{}'; d text; desfeito boolean := false; motivo text := btrim(coalesce(p_motivo, ''));
begin
  if not public.op_saida_conjunta_pode_pedir() then raise exception 'Só o Comercial, os gerentes e o Admin mexem na saída conjunta.' using errcode = 'SC000'; end if;
  if length(motivo) < 5 then raise exception 'Escreva o motivo (pelo menos 5 letras).' using errcode = 'SC004'; end if;
  select * into g from public.op_saidas_conjuntas where id = p_grupo for update;
  if not found or g.situacao <> 'aberta' then raise exception 'Esta saída conjunta não está mais aberta (já saiu ou foi desfeita). Feche a janela e veja de novo.' using errcode = 'SC005'; end if;
  select * into o from public.oples where id = p_op for update;
  if not found or o.saida_conjunta_id is distinct from g.id then raise exception 'Esta OP não está mais nesta saída conjunta. Feche a janela e veja de novo.' using errcode = 'SC006'; end if;
  if o.pausa_comercial_em is not null and o.saida_conjunta_pronta_em is not null then
    raise exception 'A OP % está pausada pelo Comercial: retome a OP antes de tirá-la do grupo (ela já está embalada e seguiria para a liberação).', o.opl using errcode = 'SC007';
  end if;
  autor := public.op_saida_conjunta_autor();
  perform set_config('acn.saida_conjunta', '1', true);
  d := public.op_saida_conjunta_soltar(o, g.numero, autor, 'tirada por ' || autor || ': ' || motivo);
  if d is not null then liberadas := liberadas || o.opl; end if;
  select count(*) into resto from public.oples where saida_conjunta_id = g.id;
  if resto < 2 then
    desfeito := true;
    for o in select * from public.oples where saida_conjunta_id = g.id order by opl for update loop
      if o.pausa_comercial_em is not null and o.saida_conjunta_pronta_em is not null then
        raise exception 'Tirar esta OP deixaria o grupo só com a OP %, que está pausada e já embalada: retome a OP % antes.', o.opl, o.opl using errcode = 'SC007';
      end if;
      d := public.op_saida_conjunta_soltar(o, g.numero, autor, 'o grupo ficou só com ela e foi desfeito');
      if d is not null then liberadas := liberadas || o.opl; end if;
    end loop;
  end if;
  perform set_config('acn.saida_conjunta', '', true);
  update public.op_saidas_conjuntas set
    situacao = case when desfeito then 'desfeita' else situacao end,
    desfeita_em = case when desfeito then now() else desfeita_em end,
    desfeita_por = case when desfeito then autor else desfeita_por end,
    desfeita_motivo = case when desfeito then 'Ficou só uma OP depois de tirar a ' || (select opl from public.oples where id = p_op) || ': ' || motivo else desfeita_motivo end,
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'tirou',
      'texto', 'Tirou a OP ' || (select opl from public.oples where id = p_op) || ': ' || motivo || case when desfeito then '. Sobrou uma OP só e o grupo foi desfeito.' else '.' end)),
    atualizado_em = now()
  where id = g.id;
  return jsonb_build_object('desfeito', desfeito, 'liberadas', to_jsonb(liberadas));
end $$;

-- Desfazer o grupo, com motivo. A FOB já embalada segue para a liberação; a CIF com frete "Pronto para sair" espera a Logística registrar a saída dele.
create or replace function public.op_saida_conjunta_desfazer(p_grupo uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare autor text; g public.op_saidas_conjuntas; o public.oples; liberadas text[] := '{}'; d text; motivo text := btrim(coalesce(p_motivo, '')); pausadas text;
begin
  if not public.op_saida_conjunta_pode_pedir() then raise exception 'Só o Comercial, os gerentes e o Admin desfazem a saída conjunta.' using errcode = 'SC000'; end if;
  if length(motivo) < 5 then raise exception 'Escreva o motivo (pelo menos 5 letras).' using errcode = 'SC004'; end if;
  select * into g from public.op_saidas_conjuntas where id = p_grupo for update;
  if not found or g.situacao <> 'aberta' then raise exception 'Esta saída conjunta não está mais aberta (já saiu ou foi desfeita). Feche a janela e veja de novo.' using errcode = 'SC005'; end if;
  select string_agg(opl, ', ' order by opl) into pausadas from public.oples where saida_conjunta_id = g.id and pausa_comercial_em is not null and saida_conjunta_pronta_em is not null;
  if pausadas is not null then
    raise exception 'A(s) OP(s) % está(ão) pausada(s) e já embalada(s): retome antes de desfazer o grupo.', pausadas using errcode = 'SC007';
  end if;
  autor := public.op_saida_conjunta_autor();
  perform set_config('acn.saida_conjunta', '1', true);
  for o in select * from public.oples where saida_conjunta_id = g.id order by opl for update loop
    d := public.op_saida_conjunta_soltar(o, g.numero, autor, 'grupo desfeito por ' || autor || ': ' || motivo);
    if d is not null then liberadas := liberadas || o.opl; end if;
  end loop;
  perform set_config('acn.saida_conjunta', '', true);
  update public.op_saidas_conjuntas set situacao = 'desfeita', desfeita_em = now(), desfeita_por = autor, desfeita_motivo = motivo,
    historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'desfez', 'texto', 'Desfez o grupo: ' || motivo)),
    atualizado_em = now()
  where id = g.id;
  return jsonb_build_object('desfeito', true, 'liberadas', to_jsonb(liberadas));
end $$;

-- A OP FOB do grupo foi embalada (o Almoxarifado ou o Telecom já gravou a embalagem): ela espera as outras.
-- Grupo só de OPs FOB (nenhum frete a esperar) sai sozinho quando a última fica pronta: não há o que a Logística registrar.
create or replace function public.op_saida_conjunta_embalada(p_op uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare autor text; g public.op_saidas_conjuntas; o public.oples; d text; pendentes text; com_frete int; liberadas text[] := '{}';
begin
  if not (select public.tem_alguma_aba(array['almoxarifado', 'telecom'])) then raise exception 'Só o Almoxarifado e o Telecom registram a embalagem.' using errcode = 'SC000'; end if;
  select * into o from public.oples where id = p_op for update;
  if not found or o.saida_conjunta_id is null then raise exception 'Esta OP não está numa saída conjunta.' using errcode = 'SC006'; end if;
  select * into g from public.op_saidas_conjuntas where id = o.saida_conjunta_id for update;
  if o.status_geral not in ('Aguardando Almox', 'Aguardando Embalagem') then raise exception 'A OP % não está mais no Almoxarifado (está em %). Atualize a tela.', o.opl, o.status_geral using errcode = 'SC014'; end if;
  if coalesce(o.frete_responsavel, '') <> 'FOB' then raise exception 'Só a OP com frete do cliente (FOB) fica esperando embalada; a OP com frete da empresa abre o pedido de frete.' using errcode = 'SC015'; end if;
  autor := public.op_saida_conjunta_autor();
  perform set_config('acn.saida_conjunta', '1', true);
  if o.saida_conjunta_pronta_em is null then
    update public.oples set saida_conjunta_pronta_em = now() where id = o.id;
    perform public.op_saida_conjunta_registrar_na_op(o, 'Embalada (frete do cliente): espera as outras OPs da saída conjunta ' || g.numero || ' para seguir junto.', null, autor);
  end if;
  -- todas prontas e nenhuma com frete a esperar: sai o grupo inteiro agora
  select count(*) filter (where public.op_saida_conjunta_estado(x) not in ('fora', 'seguiu') and x.status_geral = 'Aguardando Cotacao Frete')
    into com_frete from public.oples x where x.saida_conjunta_id = g.id;
  select string_agg(x.opl, ', ' order by x.opl) into pendentes from public.oples x
   where x.saida_conjunta_id = g.id and public.op_saida_conjunta_estado(x) not in ('pronta', 'fora', 'seguiu');
  if pendentes is null and com_frete = 0 then
    for o in select * from public.oples where saida_conjunta_id = g.id order by opl for update loop
      if public.op_saida_conjunta_estado(o) = 'pronta' then
        d := public.op_saida_conjunta_destino(o);
        update public.oples set status_geral = d, saida_conjunta_id = null, saida_conjunta_pronta_em = null where id = o.id;
        perform public.op_saida_conjunta_registrar_na_op(o, 'Saída conjunta ' || g.numero || ': todas as OPs do grupo foram embaladas (frete do cliente) e seguiram juntas para '
          || case when d = 'Aguardando Liberacao Comercial' then 'a liberação comercial' else 'o Fiscal' end || '.', d, autor);
        liberadas := liberadas || o.opl;
      else
        update public.oples set saida_conjunta_id = null, saida_conjunta_pronta_em = null where id = o.id;
      end if;
    end loop;
    update public.op_saidas_conjuntas set situacao = 'saiu', saiu_em = now(), saiu_por = autor,
      historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', autor, 'evento', 'saiu',
        'texto', 'Todas as OPs foram embaladas com frete do cliente: o grupo seguiu junto (' || array_to_string(liberadas, ', ') || ').')),
      atualizado_em = now()
    where id = g.id;
  end if;
  perform set_config('acn.saida_conjunta', '', true);
  return jsonb_build_object('numero', g.numero, 'saiu', pendentes is null and com_frete = 0, 'pendentes', pendentes, 'liberadas', to_jsonb(liberadas));
end $$;

-- A Logística registra a saída do grupo: todos os fretes "Pronto para sair" passam a "Em Trânsito" no mesmo instante e todas as OPs
-- seguem para a liberação comercial (ou para o Fiscal, se o faturamento foi antecipado). Só quando TODAS as OPs vivas estão prontas.
create or replace function public.op_saida_conjunta_registrar(p_grupo uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare autor text; g public.op_saidas_conjuntas; o public.oples; d text; e text; faltam text := ''; agora timestamptz := now(); liberadas text[] := '{}'; nfretes int := 0; n int; outras text; prontas text[];
begin
  if not public.op_saida_conjunta_pode_registrar() then raise exception 'Só a Logística, os gerentes e o Admin registram a saída do grupo.' using errcode = 'SC000'; end if;
  select * into g from public.op_saidas_conjuntas where id = p_grupo for update;
  if not found or g.situacao <> 'aberta' then raise exception 'Esta saída conjunta não está mais aberta (já saiu ou foi desfeita). Atualize a tela.' using errcode = 'SC005'; end if;
  for o in select * from public.oples where saida_conjunta_id = g.id order by opl for update loop
    e := public.op_saida_conjunta_estado(o);
    if e not in ('pronta', 'fora', 'seguiu') then
      faltam := faltam || case when faltam = '' then '' else '; ' end || o.opl || ': ' || case e
        when 'pausada' then 'está pausada pelo Comercial'
        when 'falta_embalar' then 'ainda não foi embalada'
        when 'falta_frete' then 'o frete ainda não está pronto (falta escolher ou aprovar a transportadora)'
        else e end;
    end if;
  end loop;
  if faltam <> '' then raise exception 'Ainda não dá para registrar a saída do grupo %. %', g.numero, faltam using errcode = 'SC020'; end if;
  if not exists (select 1 from public.oples x where x.saida_conjunta_id = g.id and public.op_saida_conjunta_estado(x) = 'pronta') then
    raise exception 'Nenhuma OP do grupo % está pronta para sair.', g.numero using errcode = 'SC021';
  end if;
  autor := public.op_saida_conjunta_autor();
  -- os nomes de todas as que saem, lidos ANTES de mexer (no laço cada OP deixa o grupo)
  select array_agg(x.opl order by x.opl) into prontas from public.oples x where x.saida_conjunta_id = g.id and public.op_saida_conjunta_estado(x) = 'pronta';
  perform set_config('acn.saida_conjunta', '1', true);
  for o in select * from public.oples where saida_conjunta_id = g.id order by opl loop
    if public.op_saida_conjunta_estado(o) = 'pronta' then
      update public.pcp_fretes set status = 'Em Trânsito', data_coleta = agora
       where vinculo_id = o.id and vinculo_tipo in ('op_os', 'opl') and coalesce(direcao, 'outbound') = 'outbound' and status = 'Pronto para Sair';
      get diagnostics n = row_count; nfretes := nfretes + n;
      d := public.op_saida_conjunta_destino(o);
      outras := nullif(array_to_string(array_remove(prontas, o.opl), ', '), '');
      update public.oples set status_geral = d, saida_conjunta_id = null, saida_conjunta_pronta_em = null where id = o.id;
      perform public.op_saida_conjunta_registrar_na_op(o, 'Saída conjunta ' || g.numero || ': saiu junto com ' || coalesce(outras, 'as outras OPs do grupo')
        || case when n > 0 then ' (frete em trânsito)' else ' (frete do cliente)' end || ' — segue para '
        || case when d = 'Aguardando Liberacao Comercial' then 'a liberação comercial' else 'o Fiscal' end || '.', d, autor);
      liberadas := liberadas || o.opl;
    else
      update public.oples set saida_conjunta_id = null, saida_conjunta_pronta_em = null where id = o.id;
    end if;
  end loop;
  perform set_config('acn.saida_conjunta', '', true);
  update public.op_saidas_conjuntas set situacao = 'saiu', saiu_em = agora, saiu_por = autor,
    historico = historico || jsonb_build_array(jsonb_build_object('em', agora, 'por', autor, 'evento', 'saiu',
      'texto', 'Registrou a saída do grupo: ' || array_to_string(liberadas, ', ') || ' (' || nfretes || ' frete(s) em trânsito).')),
    atualizado_em = agora
  where id = g.id;
  return jsonb_build_object('numero', g.numero, 'liberadas', to_jsonb(liberadas), 'fretes', nfretes);
end $$;

-- ═══ A PAUSA CONHECE O NOVO PASSO DO FRETE ═══════════════════════════════════
-- "Pronto para Sair" é frete já cotado: a OP não se pausa mais (a mesma regra do frete em aprovação).
create or replace function public.op_motivo_nao_pausa(p_op public.oples)
 returns text language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select case
    when p_op.excluida_em is not null then 'a OP foi excluída'
    when p_op.pausa_comercial_em is not null then 'a OP já está pausada'
    when p_op.data_inicio_producao is not null
      or exists (select 1 from jsonb_each(coalesce(p_op.partes_adaptacao -> 'instalacao', '{}'::jsonb)) x where x.value ->> 'data_inicio_producao' is not null)
      then 'a Adaptação já iniciou o serviço'
    when coalesce(p_op.status_geral, '') not in ('Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia', 'Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial',
           'Aguardando Servico de Terceiro', 'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Aguardando Agendamento Manutenção', 'Manutenção Agendada',
           'Aguardando Embalagem', 'Aguardando Cotacao Frete')
      then 'a OP já passou do ponto em que se pausa (' || coalesce(p_op.status_geral, 'sem etapa') || ')'
    when exists (select 1 from public.pcp_fretes f where f.vinculo_id = p_op.id and f.vinculo_tipo in ('op_os', 'opl') and f.status in ('Aguardando Aprovação', 'Pronto para Sair', 'Em Trânsito', 'Entregue'))
      then 'o frete já foi cotado'
    when p_op.saida_conjunta_pronta_em is not null then 'a OP já foi embalada e espera a saída conjunta'
  end;
$function$;

-- ═══ DIREITOS ════════════════════════════════════════════════════════════════
-- Quem entrou executa as funções de ler e gravar (cada uma confere quem pode); a chave pública não executa nada.
revoke all on function public.op_saida_conjunta_pode_pedir() from public, anon;
revoke all on function public.op_saida_conjunta_pode_registrar() from public, anon;
revoke all on function public.op_saida_conjunta_autor() from public, anon, authenticated;
revoke all on function public.op_saida_conjunta_fluxo(public.oples) from public, anon;
revoke all on function public.op_saida_conjunta_motivo(public.oples) from public, anon;
revoke all on function public.op_saida_conjunta_estado(public.oples) from public, anon;
revoke all on function public.op_saida_conjunta_destino(public.oples) from public, anon;
revoke all on function public.op_saidas_conjuntas_ler(uuid[], uuid) from public, anon;
revoke all on function public.op_saida_conjunta_candidatas() from public, anon;
revoke all on function public.op_saida_conjunta_criar(uuid[], text) from public, anon;
revoke all on function public.op_saida_conjunta_incluir(uuid, uuid[]) from public, anon;
revoke all on function public.op_saida_conjunta_tirar(uuid, uuid, text) from public, anon;
revoke all on function public.op_saida_conjunta_desfazer(uuid, text) from public, anon;
revoke all on function public.op_saida_conjunta_embalada(uuid) from public, anon;
revoke all on function public.op_saida_conjunta_registrar(uuid) from public, anon;
grant execute on function public.op_saida_conjunta_pode_pedir(), public.op_saida_conjunta_pode_registrar(),
  public.op_saidas_conjuntas_ler(uuid[], uuid), public.op_saida_conjunta_candidatas(),
  public.op_saida_conjunta_criar(uuid[], text), public.op_saida_conjunta_incluir(uuid, uuid[]), public.op_saida_conjunta_tirar(uuid, uuid, text),
  public.op_saida_conjunta_desfazer(uuid, text), public.op_saida_conjunta_embalada(uuid), public.op_saida_conjunta_registrar(uuid) to authenticated;

-- As pessoas do grupo (criado_por, saiu_por, desfeita_por) ganham o ID ao lado, como o resto do sistema ("Pessoa é o ID do usuário").
select public.pessoa_aplicar_lote(array['op_saidas_conjuntas']);
