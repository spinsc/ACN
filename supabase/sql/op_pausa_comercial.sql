-- Pausa da OP pelo Comercial (07/12/2026, pedido do Matheus): o Comercial pausa a OP com justificativa (falta resposta do cliente, por exemplo) e ela não anda até ele retomar.
-- Decisões: pausa só antes de a Adaptação iniciar o serviço; OP de envio até o frete ser cotado; ao retomar, o prazo de entrega SOMA os dias parados; aviso ao setor que está com a OP (na tela).
--
-- Quem segura é o BANCO (uma tela esquecida não passa): com a OP pausada não muda a etapa, não começa a produção, não separa, não embala, não registra remessa e o frete não sai da cotação.
-- Cancelar ou excluir continua valendo. Não confundir com a pausa do CRONÔMETRO da Engenharia e da Produção (colunas pausado / data_pausa), que não mudam.
-- Colunas novas nascem vazias: nenhuma OP existente é mexida.

set local lock_timeout = '4s';

alter table public.oples
  add column if not exists pausa_comercial_em timestamptz,
  add column if not exists pausa_comercial_motivo text,
  add column if not exists pausa_comercial_por text,
  add column if not exists pausa_comercial_por_pessoa_id uuid;
alter table public.oples drop constraint if exists oples_pausa_comercial_com_motivo;
alter table public.oples add constraint oples_pausa_comercial_com_motivo check (pausa_comercial_em is null or btrim(coalesce(pausa_comercial_motivo, '')) <> '');
comment on column public.oples.pausa_comercial_em is 'OP pausada pelo Comercial desde este instante (nula = andando). Só as funções op_pausar e op_retomar mudam.';

-- ── quem pode (a mesma regra da tela, temPoderDeGerente) ──
create or replace function public.op_pode_pausar() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.auth_usuarios u where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
                    and (u.perfil = 'Admin' or u.perfil ilike 'gerente%' or u.perfil in ('Comercial', 'CRM', 'Licitações', 'Licitacoes')));
$$;

-- ── o porquê de não poder pausar (nulo = pode) ──
create or replace function public.op_motivo_nao_pausa(p_op public.oples) returns text
language sql stable security definer set search_path = public, pg_temp as $$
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
    when exists (select 1 from public.pcp_fretes f where f.vinculo_id = p_op.id and f.vinculo_tipo in ('op_os', 'opl') and f.status in ('Aguardando Aprovação', 'Em Trânsito', 'Entregue'))
      then 'o frete já foi cotado'
  end;
$$;

-- ── pausar ──
create or replace function public.op_pausar(p_ids uuid[], p_motivo text) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.oples; porque text; recusas text := ''; n int := 0; autor text; visto text; quem_id uuid;
begin
  if not public.op_pode_pausar() then raise exception 'Só o Comercial, os gerentes e o Admin pausam uma OP.' using errcode = 'PA000'; end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Escreva a justificativa da pausa (pelo menos 5 letras).' using errcode = 'PA001'; end if;
  if coalesce(array_length(p_ids, 1), 0) not between 1 and 100 then raise exception 'Escolha de 1 a 100 OPs.' using errcode = 'PA002'; end if;
  select u.id, u.nome into quem_id, autor from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select u.nome into visto from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1;
  if visto is distinct from autor then autor := coalesce(autor, '') || ' (vendo como ' || coalesce(visto, '') || ')'; end if;

  perform set_config('acn.pausa', '1', true);
  for o in select * from public.oples where id = any(p_ids) order by opl for update loop
    porque := public.op_motivo_nao_pausa(o);
    if porque is not null then recusas := recusas || case when recusas = '' then '' else '; ' end || o.opl || ': ' || porque; continue; end if;
    update public.oples set pausa_comercial_em = now(), pausa_comercial_motivo = btrim(p_motivo), pausa_comercial_por = autor where id = o.id;
    insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
    values (o.id, o.opl, 'Comercial', 'OP PAUSADA pelo Comercial. Justificativa: ' || btrim(p_motivo), o.status_geral, o.status_geral, autor, now());
    n := n + 1;
  end loop;
  perform set_config('acn.pausa', '', true);
  if recusas <> '' then raise exception 'Nada foi pausado. %', recusas using errcode = 'PA003'; end if;
  if n <> array_length(p_ids, 1) then raise exception 'Nada foi pausado: alguma OP não foi encontrada.' using errcode = 'PA004'; end if;
  return n;
end $$;

-- ── retomar: soma os dias parados ao prazo de entrega ──
create or replace function public.op_retomar(p_ids uuid[], p_obs text default null) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.oples; n int := 0; autor text; visto text; dias int; base date; novo_prazo date; frase text; faltam int; feitos int; novo text;
begin
  if not public.op_pode_pausar() then raise exception 'Só o Comercial, os gerentes e o Admin retomam uma OP.' using errcode = 'PA000'; end if;
  if coalesce(array_length(p_ids, 1), 0) not between 1 and 100 then raise exception 'Escolha de 1 a 100 OPs.' using errcode = 'PA002'; end if;
  select u.nome into autor from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select u.nome into visto from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1;
  if visto is distinct from autor then autor := coalesce(autor, '') || ' (vendo como ' || coalesce(visto, '') || ')'; end if;

  perform set_config('acn.pausa', '1', true);
  for o in select * from public.oples where id = any(p_ids) and pausa_comercial_em is not null order by opl for update loop
    dias := greatest(0, (now() at time zone 'America/Sao_Paulo')::date - (o.pausa_comercial_em at time zone 'America/Sao_Paulo')::date);
    base := case when o.veiculo_chegou_em is not null then (o.veiculo_chegou_em at time zone 'America/Sao_Paulo')::date else o.data_chegada_veiculo end;
    update public.oples set pausa_comercial_em = null, pausa_comercial_motivo = null, pausa_comercial_por = null,
      -- OP com prazo em dias cuja data ainda é a calculada: soma nos dias (o gatilho refaz a data e a mudança da chegada não perde a pausa); nas demais soma direto na data
      prazo_dias_apos_chegada = case when dias > 0 and o.prazo_dias_apos_chegada is not null and base is not null and o.data_prevista_entrega = base + o.prazo_dias_apos_chegada
                                     then o.prazo_dias_apos_chegada + dias else o.prazo_dias_apos_chegada end,
      data_prevista_entrega = case when dias > 0 and o.data_prevista_entrega is not null then o.data_prevista_entrega + dias else o.data_prevista_entrega end
    where id = o.id
    returning data_prevista_entrega into novo_prazo;
    frase := 'OP RETOMADA pelo Comercial depois de ' || dias || ' dia(s) pausada.'
      || case when dias > 0 and o.data_prevista_entrega is not null then ' Prazo de entrega: ' || to_char(o.data_prevista_entrega, 'DD/MM/YYYY') || ' → ' || to_char(novo_prazo, 'DD/MM/YYYY') || '.' else '' end
      || case when btrim(coalesce(p_obs, '')) <> '' then ' ' || btrim(p_obs) else '' end;
    insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
    values (o.id, o.opl, 'Comercial', frase, o.status_geral, o.status_geral, autor, now());
    -- OP "somente serviço de terceiro": se os serviços terminaram enquanto estava pausada, segue agora (mesma conta de terceiros_avancar_op)
    if o.fluxo_entrega = 'somente_servico_terceiro' and o.status_geral = 'Aguardando Servico de Terceiro' then
      select count(*) filter (where s.status in ('solicitado', 'agendado')), count(*) filter (where s.status = 'realizado')
        into faltam, feitos from public.terceiros_servicos s where s.ligacao_tipo = 'op' and s.ligacao_id = o.id;
      if faltam = 0 and feitos > 0 then
        novo := case when o.fat_antecipado_em is null then 'Aguardando Liberacao Comercial' when o.data_emissao_nf is not null then 'Faturado e Disponivel para Entrega' else 'Aguarda Emissao NF' end;
        update public.oples set status_geral = novo where id = o.id;
        insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
        values (o.id, o.opl, 'Serviços de terceiros', 'Todos os serviços de terceiro foram realizados — a OP segue para a etapa seguinte', o.status_geral, novo, autor, now());
      end if;
    end if;
    n := n + 1;
  end loop;
  perform set_config('acn.pausa', '', true);
  if n = 0 then raise exception 'Nada a retomar: a OP não está pausada (alguém já retomou).' using errcode = 'PA005'; end if;
  return n;
end $$;

-- ── a trava ──
create or replace function public.oples_segurar_pausada() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if coalesce(current_setting('acn.pausa', true), '') = '1' then return new; end if;
  if new.pausa_comercial_em is distinct from old.pausa_comercial_em or new.pausa_comercial_motivo is distinct from old.pausa_comercial_motivo then
    raise exception 'A pausa da OP só se muda pelos botões Pausar e Retomar.' using errcode = 'PA010';
  end if;
  if old.pausa_comercial_em is not null and (
       (new.status_geral is distinct from old.status_geral and coalesce(new.status_geral, '') not in ('Cancelado', 'Cancelada'))
    or (new.data_inicio_producao is distinct from old.data_inicio_producao and new.data_inicio_producao is not null)
    or new.partes_adaptacao is distinct from old.partes_adaptacao
    or new.envio_partes is distinct from old.envio_partes) then
    raise exception 'A OP % está PAUSADA pelo Comercial (%). Ela não anda até o Comercial retomar.', old.opl, old.pausa_comercial_motivo using errcode = 'PA011';
  end if;
  return new;
end $$;
drop trigger if exists oples_segurar_pausada on public.oples;
create trigger oples_segurar_pausada before update on public.oples for each row
  when (old.pausa_comercial_em is not null or new.pausa_comercial_em is not null)
  execute function public.oples_segurar_pausada();

-- remessa nova e frete saindo da cotação também não, com a OP pausada
create or replace function public.op_remessa_segurar_pausada() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_opl text; v_motivo text;
begin
  select o.opl, o.pausa_comercial_motivo into v_opl, v_motivo from public.oples o where o.id = new.opl_id and o.pausa_comercial_em is not null;
  if found then raise exception 'A OP % está PAUSADA pelo Comercial (%). Nada é enviado até o Comercial retomar.', v_opl, v_motivo using errcode = 'PA011'; end if;
  return new;
end $$;
drop trigger if exists op_remessa_segurar_pausada on public.op_remessas;
create trigger op_remessa_segurar_pausada before insert on public.op_remessas for each row execute function public.op_remessa_segurar_pausada();

create or replace function public.frete_segurar_pausada() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_opl text; v_motivo text;
begin
  select o.opl, o.pausa_comercial_motivo into v_opl, v_motivo from public.oples o
   where o.id = new.vinculo_id and new.vinculo_tipo in ('op_os', 'opl') and o.pausa_comercial_em is not null;
  if found then raise exception 'A OP % está PAUSADA pelo Comercial (%). O frete não sai da cotação até o Comercial retomar.', v_opl, v_motivo using errcode = 'PA011'; end if;
  return new;
end $$;
drop trigger if exists frete_segurar_pausada on public.pcp_fretes;
create trigger frete_segurar_pausada before update of status on public.pcp_fretes for each row
  when (old.status = 'Cotação' and new.status is distinct from old.status and new.status <> 'Cancelado')
  execute function public.frete_segurar_pausada();

-- o serviço de terceiro pode ser dado como realizado; a OP pausada só não avança sozinha (avança ao retomar)
do $ajuste$
declare d text := pg_get_functiondef('public.terceiros_avancar_op'::regproc);
begin
  if position('pausa_comercial_em' in d) > 0 then return; end if;
  if position('if not found or o.fluxo_entrega is distinct from ''somente_servico_terceiro'' then return new; end if;' in d) = 0
     or position('fat_antecipado_em, data_emissao_nf into o' in d) = 0 then
    raise exception 'terceiros_avancar_op mudou: ajustar à mão';
  end if;
  d := replace(d, 'fat_antecipado_em, data_emissao_nf into o', 'fat_antecipado_em, data_emissao_nf, pausa_comercial_em into o');
  d := replace(d, 'if not found or o.fluxo_entrega is distinct from ''somente_servico_terceiro'' then return new; end if;',
                  'if not found or o.fluxo_entrega is distinct from ''somente_servico_terceiro'' then return new; end if;' || E'\n  if o.pausa_comercial_em is not null then return new; end if;   -- pausada pelo Comercial (07/12/2026): avança em op_retomar');
  execute d;
end $ajuste$;

revoke all on function public.oples_segurar_pausada(), public.op_remessa_segurar_pausada(), public.frete_segurar_pausada() from public, anon, authenticated;
revoke all on function public.op_motivo_nao_pausa(public.oples) from public, anon, authenticated;
revoke all on function public.op_pode_pausar(), public.op_pausar(uuid[], text), public.op_retomar(uuid[], text) from public, anon;
grant execute on function public.op_pode_pausar(), public.op_pausar(uuid[], text), public.op_retomar(uuid[], text) to authenticated;

-- pessoa por ID (renomear o usuário leva o nome novo)
insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo)
select 'oples', 'pausa_comercial_por', 'pausa_comercial_por_pessoa_id', 'nome'
where not exists (select 1 from public.pessoa_colunas where tabela = 'oples' and coluna = 'pausa_comercial_por');
select public.pessoa_aplicar_lote(array['oples']);
