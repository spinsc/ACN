-- Roteiro de montagem, fatia R2 (PLANO_ROTEIRO_MONTAGEM.md, 27/12/2026): quem monta marca as etapas na OP.
-- Decisão D2 do Matheus: marca SEM travar (a OP conclui com etapa sem marcar; o sistema avisa). Só se marca com a produção iniciada; quem marca é a Adaptação (aba producao), o Telecom e o Admin.
-- Nada se apaga: desmarcar guarda quem e quando. Sem chave estrangeira para a OP de propósito (tabela de muitas telas; a função confere que a OP existe).
-- Gravar e ler só pelas funções. Desfazer: roteiro_r2_reverter.sql.

create table public.roteiro_marcas (
  id uuid primary key default gen_random_uuid(),
  opl_id uuid not null,
  etapa_id uuid not null references public.roteiro_etapas(id),
  marcada_em timestamptz not null default now(),
  marcada_por_id uuid not null,
  desmarcada_em timestamptz,
  desmarcada_por_id uuid
);
create unique index roteiro_marcas_ativa on public.roteiro_marcas (opl_id, etapa_id) where desmarcada_em is null;
alter table public.roteiro_marcas enable row level security;
create policy etapa17_le on public.roteiro_marcas for select to authenticated using ((select public.esta_logado()));
revoke all on public.roteiro_marcas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.roteiro_marcas from authenticated;

-- as marcas que valem, com o nome de hoje de quem marcou (o nome não é guardado: um renome no Admin acompanha sozinho)
create or replace function public.roteiro_marcas_da_op(p_opl uuid)
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('etapa_id', m.etapa_id, 'em', m.marcada_em, 'por', coalesce(u.nome, '')) order by m.marcada_em), '[]'::jsonb)
    from public.roteiro_marcas m left join public.auth_usuarios u on u.id = m.marcada_por_id
   where m.opl_id = p_opl and m.desmarcada_em is null and (select public.esta_logado());
$f$;
revoke all on function public.roteiro_marcas_da_op(uuid) from public, anon;
grant execute on function public.roteiro_marcas_da_op(uuid) to authenticated;

create or replace function public.roteiro_marcar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  v_opl uuid; v_etapa uuid; v_marcar boolean; v_ator uuid;
  v_status text; v_veiculo uuid; v_excluida timestamptz;
  e public.roteiro_etapas; v_marca uuid;
begin
  select coalesce((select r.id from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), u.id) into v_ator
    from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false) limit 1;
  if v_ator is null or not coalesce((select public.tem_alguma_aba(array['producao', 'telecom'])), false) then
    raise exception 'Quem marca o roteiro é a Adaptação ou o Telecom.' using errcode = 'RM020';
  end if;
  begin
    v_opl := nullif(p ->> 'opl_id', '')::uuid; v_etapa := nullif(p ->> 'etapa_id', '')::uuid; v_marcar := (p ->> 'marcar')::boolean;
  exception when others then raise exception 'Pedido inválido.' using errcode = 'RM002';
  end;
  if v_opl is null or v_etapa is null or v_marcar is null then raise exception 'Pedido inválido.' using errcode = 'RM002'; end if;

  select o.status_geral, o.veiculo_id, o.excluida_em into v_status, v_veiculo, v_excluida from public.oples o where o.id = v_opl;
  if not found or v_excluida is not null then raise exception 'OP não encontrada.' using errcode = 'RM021'; end if;
  if v_status is null or v_status not in ('Em Producao', 'Em Retrabalho') then
    raise exception 'As etapas se marcam com a produção iniciada (a OP não está em produção agora).' using errcode = 'RM022';
  end if;

  select * into e from public.roteiro_etapas where id = v_etapa;
  if e.id is null or (v_marcar and e.removida_em is not null) then raise exception 'Esta etapa foi tirada do roteiro. Leia de novo.' using errcode = 'RM003'; end if;
  if e.veiculo_id is distinct from v_veiculo then raise exception 'Esta etapa é do roteiro de outro carro. Leia de novo.' using errcode = 'RM023'; end if;

  perform pg_advisory_xact_lock(hashtextextended('roteiro-marca:' || v_opl || ':' || v_etapa, 0));
  select m.id into v_marca from public.roteiro_marcas m where m.opl_id = v_opl and m.etapa_id = v_etapa and m.desmarcada_em is null;
  if v_marcar then
    if v_marca is not null then return jsonb_build_object('ok', true, 'ja_marcada', true); end if;
    insert into public.roteiro_marcas (opl_id, etapa_id, marcada_por_id) values (v_opl, v_etapa, v_ator);
  elsif v_marca is not null then
    update public.roteiro_marcas set desmarcada_em = now(), desmarcada_por_id = v_ator where id = v_marca;
  end if;
  return jsonb_build_object('ok', true);
end
$f$;
revoke all on function public.roteiro_marcar(jsonb) from public, anon;
grant execute on function public.roteiro_marcar(jsonb) to authenticated;
