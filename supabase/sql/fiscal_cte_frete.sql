-- Frete cotado pela Logística × conhecimento de frete (CT-e) pago por nós (25/12/2026). Uma pessoa LIGA o CT-e ao frete (o sistema só sugere); a diferença só AVISA, nunca trava.
-- A tolerância é a mesma da conferência nota × pedido (2% de partida). Nada se apaga: desligar guarda quem, quando e o motivo. Sem chave estrangeira de propósito: o XML que chega depois do
-- CT-e só-PDF apaga e regrava o conhecimento.

create table if not exists public.fiscal_cte_fretes (
  id uuid primary key default gen_random_uuid(),
  chave text not null check (chave ~ '^[0-9]{44}$'),
  frete_id uuid not null,
  ligado_em timestamptz not null default now(),
  ligado_por_id uuid, ligado_por_nome text,
  desligado_em timestamptz, desligado_por_id uuid, desligado_por_nome text, desligado_motivo text
);
create unique index if not exists fiscal_cte_fretes_ativa on public.fiscal_cte_fretes (chave) where desligado_em is null;
alter table public.fiscal_cte_fretes enable row level security;
revoke all on public.fiscal_cte_fretes from anon, public;
revoke insert, update, delete, truncate on public.fiscal_cte_fretes from authenticated;
drop policy if exists fiscal_cte_fretes_le on public.fiscal_cte_fretes;
create policy fiscal_cte_fretes_le on public.fiscal_cte_fretes for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras', 'logistica'])));

create or replace function public.fiscal_cte_frete_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := p ->> 'acao';
  v_chave text := p ->> 'chave';
  v_frete uuid := nullif(p ->> 'frete_id', '')::uuid;
  v_motivo text := nullif(btrim(coalesce(p ->> 'motivo', '')), '');
  c public.fiscal_ctes; f record; a public.fiscal_cte_fretes;
  v_ator uuid; v_nome text;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras', 'logistica'])) then
    raise exception 'Sem permissão para ligar o conhecimento de frete.' using errcode = 'FT001';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = (select public.uid_efetivo()) limit 1;
  if v_chave is null then raise exception 'Falta o conhecimento de frete.' using errcode = 'FT002'; end if;
  perform pg_advisory_xact_lock(hashtext('fiscal_cte_fretes:' || v_chave));
  select * into a from public.fiscal_cte_fretes l where l.chave = v_chave and l.desligado_em is null for update;

  if v_acao = 'ligar' then
    select * into c from public.fiscal_ctes t where t.chave = v_chave;
    if c.id is null then raise exception 'Este conhecimento de frete não está guardado.' using errcode = 'FT002'; end if;
    if not c.pago_por_nos then raise exception 'Este frete não é pago por nós: não há o que comparar.' using errcode = 'FT003'; end if;
    if exists (select 1 from public.fiscal_ctes_eventos e where e.chave = v_chave and e.tp_evento = '110111' and coalesce(e.cstat, '135') in ('135', '136', '155')) then
      raise exception 'Este conhecimento de frete foi cancelado.' using errcode = 'FT004';
    end if;
    select p2.id, p2.status into f from public.pcp_fretes p2 where p2.id = v_frete;
    if f.id is null then raise exception 'Este frete não foi encontrado na Logística.' using errcode = 'FT005'; end if;
    if f.status = 'Cancelado' then raise exception 'Este frete da Logística está cancelado.' using errcode = 'FT005'; end if;
    if a.id is not null then raise exception 'Este conhecimento já está ligado a um frete: desligue antes de ligar outro.' using errcode = 'FT006'; end if;
    insert into public.fiscal_cte_fretes (chave, frete_id, ligado_por_id, ligado_por_nome) values (v_chave, v_frete, v_ator, v_nome);
  elsif v_acao = 'desligar' then
    if a.id is null then raise exception 'Este conhecimento não está ligado a frete nenhum (alguém já desligou?).' using errcode = 'FT007'; end if;
    if v_motivo is null or length(v_motivo) < 5 then raise exception 'Diga o motivo (5 letras ou mais).' using errcode = 'FT008'; end if;
    update public.fiscal_cte_fretes set desligado_em = now(), desligado_por_id = v_ator, desligado_por_nome = v_nome, desligado_motivo = v_motivo where id = a.id;
  else
    raise exception 'Ação desconhecida.' using errcode = 'FT009';
  end if;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.fiscal_cte_frete_gravar(jsonb) from public, anon;
grant execute on function public.fiscal_cte_frete_gravar(jsonb) to authenticated;

-- A leitura: as ligações em vigor, os fretes da Logística que dá para comparar e a tolerância. O valor cotado só vai a quem vê valores.
create or replace function public.fiscal_cte_fretes_ler()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_valores boolean := (select public.pode_ver_valores());
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras', 'logistica'])) then
    raise exception 'Sem permissão para comparar os fretes.' using errcode = 'FT001';
  end if;
  return jsonb_build_object(
    'tolerancia', (select t.tolerancia_pct from public.compras_conferencia_tolerancias t order by t.definida_em desc limit 1),
    'ligacoes', coalesce((select jsonb_agg(jsonb_build_object('chave', l.chave, 'frete_id', l.frete_id, 'ligado_em', l.ligado_em, 'por', l.ligado_por_nome))
                            from public.fiscal_cte_fretes l where l.desligado_em is null), '[]'::jsonb),
    'fretes', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'status', f.status, 'direcao', f.direcao, 'descricao', f.descricao, 'destino', f.destino, 'origem', f.origem,
               'transportadora', f.transportadora, 'numero_cte', f.numero_cte, 'data_coleta', f.data_coleta, 'data_entrega', f.data_entrega, 'criado_em', f.criado_em,
               'referente', f.vinculo_desc, 'valor', case when v_valores then v.valor_frete end) order by f.criado_em desc)
        from public.pcp_fretes f left join public.pcp_fretes_valores v on v.frete_id = f.id
       where f.status <> 'Cancelado' and f.criado_em > now() - interval '400 days'), '[]'::jsonb));
end;
$$;
revoke all on function public.fiscal_cte_fretes_ler() from public, anon;
grant execute on function public.fiscal_cte_fretes_ler() to authenticated;
