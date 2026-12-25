-- Comercial, Onda 4 (PLANO_COMERCIAL 4.1 e 4.3; decisões D4 e D25 a D28 do Matheus, 24 e 25/12/2026): a DATA PROMETIDA AO CLIENTE, separada da previsão da fábrica.
--   * D25: é copiada do que a Nova OP já pede: a data (envio) ou "N dias depois da chegada do carro" (adaptação). Gravada no INSERT por gatilho (vale para Nova OP, cópia, lote e
--     desmembrar). Nenhuma OP que já existe é preenchida. OP de garantia não é venda e não ganha data prometida.
--   * "Dias depois da chegada": vira data quando o carro chega (dia da chegada em Brasília + N). Depois disso, mudar o prazo da fábrica não mexe na data prometida.
--   * D26: depois só muda pela função op_prometida_gravar (responsável ou vendedor da OP, gerentes e Admin), com motivo e histórico. Um gatilho barra a mudança direta.
--   * D27: ao retomar uma OP pausada, a tela pergunta se os dias parados somam à data prometida (op_retomar ganhou p_somar_prometida, falso por padrão).
--   * D28: o aviso de entrega ao Comercial passa a sair pela data prometida, e a previsão da fábrica depois da prometida também avisa. OP sem data prometida segue como era.
-- As funções do Calendário são alteradas por REMENDO do texto vivo (outras frentes também as remendaram: nunca recriar do zero).
-- Reverter: comercial_data_prometida_reverter.sql. Teste (tudo desfeito): comercial_data_prometida_teste.sql.

set local lock_timeout = '3s';

alter table public.oples
  add column if not exists data_prometida date,
  add column if not exists prometida_dias integer;
alter table public.oples drop constraint if exists oples_prometida_dias_ck;
alter table public.oples add constraint oples_prometida_dias_ck check (prometida_dias is null or (prometida_dias >= 0 and prometida_dias <= 3650));
comment on column public.oples.data_prometida is 'Data prometida ao cliente (PLANO_COMERCIAL 4.1). Separada da previsão da fábrica (data_prevista_entrega); depois de gravada só muda pela função op_prometida_gravar, com motivo.';
comment on column public.oples.prometida_dias is 'Quando a promessa é "N dias depois da chegada do carro": o N. data_prometida é preenchida quando o carro chega.';

-- ── a promessa nasce com a OP ──
create or replace function public.oples_prometida_preencher() returns trigger
language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  if new.data_prometida is null and new.prometida_dias is null and coalesce(new.tipo_projeto, '') <> 'Garantia' then
    if new.prazo_dias_apos_chegada is not null then new.prometida_dias := new.prazo_dias_apos_chegada;
    -- uma data que já passou não é promessa feita agora (cópia ou desmembrar de OP antiga)
    elsif new.data_prevista_entrega >= (now() at time zone 'America/Sao_Paulo')::date then new.data_prometida := new.data_prevista_entrega;
    end if;
  end if;
  if new.prometida_dias is not null and new.veiculo_chegou_em is not null then
    new.data_prometida := (new.veiculo_chegou_em at time zone 'America/Sao_Paulo')::date + new.prometida_dias;
  end if;
  return new;
end $$;
-- roda depois de oples_calcular_entrega_pela_chegada (ordem alfabética dos gatilhos), que já calculou a previsão
drop trigger if exists oples_prometida_preencher on public.oples;
create trigger oples_prometida_preencher before insert on public.oples for each row execute function public.oples_prometida_preencher();

-- ── o carro chegou (ou a chegada foi corrigida): a promessa em dias vira data ──
create or replace function public.oples_prometida_chegada() returns trigger
language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  new.data_prometida := case when new.veiculo_chegou_em is null then null
    else (new.veiculo_chegou_em at time zone 'America/Sao_Paulo')::date + new.prometida_dias end;
  return new;
end $$;
drop trigger if exists oples_prometida_chegada on public.oples;
create trigger oples_prometida_chegada before update of veiculo_chegou_em on public.oples for each row
  when (new.prometida_dias is not null and old.veiculo_chegou_em is distinct from new.veiculo_chegou_em)
  execute function public.oples_prometida_chegada();

-- ── a OP passou a envio: não há carro para chegar, a promessa em dias vira a data da previsão ──
create or replace function public.oples_prometida_sem_carro() returns trigger
language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  new.data_prometida := new.data_prevista_entrega;
  new.prometida_dias := null;
  return new;
end $$;
drop trigger if exists oples_prometida_sem_carro on public.oples;
create trigger oples_prometida_sem_carro before update of fluxo_entrega, tipo_projeto on public.oples for each row
  when (new.prometida_dias is not null and new.data_prometida is null
        and (coalesce(new.fluxo_entrega, '') like 'envio%' or new.tipo_projeto = 'Venda para Envio')
        and (old.fluxo_entrega is distinct from new.fluxo_entrega or old.tipo_projeto is distinct from new.tipo_projeto))
  execute function public.oples_prometida_sem_carro();

-- ── ninguém muda a promessa por fora da janela própria ──
create or replace function public.oples_prometida_segurar() returns trigger
language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  if coalesce(current_setting('acn.prometida', true), '') <> '1' then
    raise exception 'A data prometida ao cliente só muda pela janela "Data prometida", com o motivo.' using errcode = 'PR010';
  end if;
  return new;
end $$;
drop trigger if exists oples_prometida_segurar on public.oples;
create trigger oples_prometida_segurar before update of data_prometida, prometida_dias on public.oples for each row
  when (old.data_prometida is distinct from new.data_prometida or old.prometida_dias is distinct from new.prometida_dias)
  execute function public.oples_prometida_segurar();

create or replace function public.op_prometida_texto(p_data date, p_dias integer) returns text
language sql immutable set search_path to 'public', 'pg_temp' as $$
  select case when p_data is not null then to_char(p_data, 'DD/MM/YYYY')
              when p_dias is not null then p_dias || ' dia(s) depois da chegada do carro'
              else 'sem data prometida' end;
$$;

-- ── mudar a promessa, com motivo (D26) ──
create or replace function public.op_prometida_gravar(p_id uuid, p_data date, p_dias integer, p_motivo text, p_data_vista date default null, p_dias_vistos integer default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  o public.oples; quem uuid; autor text; nova_data date; novos_dias integer; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Informe o motivo (pelo menos 5 letras).' using errcode = 'PR001'; end if;
  if (p_data is null) = (p_dias is null) then raise exception 'Informe a data prometida ou os dias depois da chegada do carro (um dos dois).' using errcode = 'PR002'; end if;
  if p_dias is not null and (p_dias < 0 or p_dias > 3650) then raise exception 'Os dias depois da chegada vão de 0 a 3650.' using errcode = 'PR002'; end if;
  if p_data is not null and (p_data < hoje - 3650 or p_data > hoje + 3650) then raise exception 'A data prometida está fora do limite (10 anos).' using errcode = 'PR002'; end if;

  select * into o from public.oples where id = p_id and excluida_em is null for update;
  if not found then raise exception 'OP não encontrada (pode ter sido excluída). Atualize a tela.' using errcode = 'PR003'; end if;
  if o.status_geral = 'Cancelado' then raise exception 'A OP está cancelada.' using errcode = 'PR003'; end if;

  select a.id into quem from public.auth_usuarios a where a.auth_id = public.uid_efetivo() and coalesce(a.ativo, false) limit 1;
  if not (public.op_eh_gerente() or coalesce(quem in (o.responsavel_comercial_pessoa_id, o.vendedor_pessoa_id), false)) then
    raise exception 'Só o responsável ou o vendedor da OP, os gerentes e o Admin mudam a data prometida.' using errcode = 'PR000';
  end if;
  if o.data_prometida is distinct from p_data_vista or o.prometida_dias is distinct from p_dias_vistos then
    raise exception 'A data prometida desta OP mudou enquanto a janela estava aberta. Atualize a tela e confira.' using errcode = 'PR004';
  end if;

  if p_data is not null then nova_data := p_data; novos_dias := null;
  else
    novos_dias := p_dias;
    nova_data := case when o.veiculo_chegou_em is not null then (o.veiculo_chegou_em at time zone 'America/Sao_Paulo')::date + p_dias end;
  end if;
  if nova_data is not distinct from o.data_prometida and novos_dias is not distinct from o.prometida_dias then
    raise exception 'Essa já é a data prometida da OP.' using errcode = 'PR005';
  end if;

  autor := public.op_cancelamento_autor();
  perform set_config('acn.prometida', '1', true);
  update public.oples set data_prometida = nova_data, prometida_dias = novos_dias where id = p_id;
  perform set_config('acn.prometida', '', true);
  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
  values (p_id, o.opl, 'Comercial', 'Data prometida ao cliente: ' || public.op_prometida_texto(o.data_prometida, o.prometida_dias) || ' → '
          || public.op_prometida_texto(nova_data, novos_dias) || '. Motivo: ' || btrim(p_motivo), o.status_geral, o.status_geral, autor, now());
  return jsonb_build_object('data_prometida', nova_data, 'prometida_dias', novos_dias);
end $$;

-- ── retomar: os dias parados somam ao prazo da fábrica e, se a pessoa disser, à data prometida (D27) ──
drop function if exists public.op_retomar(uuid[], text);
create or replace function public.op_retomar(p_ids uuid[], p_obs text default null, p_somar_prometida boolean default false) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.oples; n int := 0; autor text; visto text; dias int; base date; novo_prazo date; nova_prometida date; novos_prometidos int; frase text; faltam int; feitos int; novo text;
begin
  if not public.op_pode_pausar() then raise exception 'Só o Comercial, os gerentes e o Admin retomam uma OP.' using errcode = 'PA000'; end if;
  if coalesce(array_length(p_ids, 1), 0) not between 1 and 100 then raise exception 'Escolha de 1 a 100 OPs.' using errcode = 'PA002'; end if;
  select u.nome into autor from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  select u.nome into visto from public.auth_usuarios u where u.auth_id = public.uid_efetivo() limit 1;
  if visto is distinct from autor then autor := coalesce(autor, '') || ' (vendo como ' || coalesce(visto, '') || ')'; end if;

  perform set_config('acn.pausa', '1', true);
  perform set_config('acn.prometida', '1', true);
  for o in select * from public.oples where id = any(p_ids) and pausa_comercial_em is not null order by opl for update loop
    dias := greatest(0, (now() at time zone 'America/Sao_Paulo')::date - (o.pausa_comercial_em at time zone 'America/Sao_Paulo')::date);
    base := case when o.veiculo_chegou_em is not null then (o.veiculo_chegou_em at time zone 'America/Sao_Paulo')::date else o.data_chegada_veiculo end;
    update public.oples set pausa_comercial_em = null, pausa_comercial_motivo = null, pausa_comercial_por = null,
      -- OP com prazo em dias cuja data ainda é a calculada: soma nos dias (o gatilho refaz a data e a mudança da chegada não perde a pausa); nas demais soma direto na data
      prazo_dias_apos_chegada = case when dias > 0 and o.prazo_dias_apos_chegada is not null and base is not null and o.data_prevista_entrega = base + o.prazo_dias_apos_chegada
                                     then o.prazo_dias_apos_chegada + dias else o.prazo_dias_apos_chegada end,
      data_prevista_entrega = case when dias > 0 and o.data_prevista_entrega is not null then o.data_prevista_entrega + dias else o.data_prevista_entrega end,
      data_prometida = case when p_somar_prometida and dias > 0 and o.data_prometida is not null then o.data_prometida + dias else o.data_prometida end,
      prometida_dias = case when p_somar_prometida and dias > 0 and o.prometida_dias is not null then least(o.prometida_dias + dias, 3650) else o.prometida_dias end
    where id = o.id
    returning data_prevista_entrega, data_prometida, prometida_dias into novo_prazo, nova_prometida, novos_prometidos;
    frase := 'OP RETOMADA pelo Comercial depois de ' || dias || ' dia(s) pausada.'
      || case when dias > 0 and o.data_prevista_entrega is not null then ' Prazo de entrega: ' || to_char(o.data_prevista_entrega, 'DD/MM/YYYY') || ' → ' || to_char(novo_prazo, 'DD/MM/YYYY') || '.' else '' end
      || case when o.data_prometida is null and o.prometida_dias is null then ''
              when nova_prometida is distinct from o.data_prometida or novos_prometidos is distinct from o.prometida_dias
                then ' Data prometida ao cliente: ' || public.op_prometida_texto(o.data_prometida, o.prometida_dias) || ' → ' || public.op_prometida_texto(nova_prometida, novos_prometidos) || ' (dias parados somados).'
              when dias > 0 then ' Data prometida ao cliente mantida.' else '' end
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
  perform set_config('acn.prometida', '', true);
  if n = 0 then raise exception 'Nada a retomar: a OP não está pausada (alguém já retomou).' using errcode = 'PA005'; end if;
  return n;
end $$;

revoke all on function public.oples_prometida_preencher(), public.oples_prometida_chegada(), public.oples_prometida_sem_carro(), public.oples_prometida_segurar() from public, anon, authenticated;
revoke all on function public.op_prometida_texto(date, integer), public.op_prometida_gravar(uuid, date, integer, text, date, integer), public.op_retomar(uuid[], text, boolean) from public, anon;
grant execute on function public.op_prometida_gravar(uuid, date, integer, text, date, integer), public.op_retomar(uuid[], text, boolean) to authenticated;

-- ── Calendário (D28): a entrega de OP com data prometida aparece e avisa pela data prometida; risco (previsão depois da prometida) também avisa ──
do $remendo$
declare d text; bloco text; novo text; i int; j int;
begin
  d := replace(pg_get_functiondef('public.calendario_eventos_base_1(date,date)'::regprocedure), E'\r', '');
  if (length(d) - length(replace(d, $a$select 'op_entrega'$a$, ''))) / length($a$select 'op_entrega'$a$) <> 1 then raise exception 'calendario_eventos_base_1 mudou: não achei o ramo da entrega de OP'; end if;
  i := position($a$select 'op_entrega'$a$ in d);
  j := position('union all' in substr(d, i));
  if j = 0 then raise exception 'calendario_eventos_base_1 mudou: não achei o fim do ramo da entrega de OP'; end if;
  bloco := substr(d, i, j - 1);

  novo := replace(bloco, $a$o.data_prevista_entrega, null::time,$a$, $n$coalesce(o.data_prometida, o.data_prevista_entrega), null::time,$n$);
  if novo = bloco then raise exception 'remendo 1 da entrega de OP não se aplicou'; end if;
  bloco := novo;
  novo := replace(bloco, $a$'Previsão de entrega · ' || o.status_geral$a$,
    $n$case when o.data_prometida is not null then 'Prometida ao cliente' || coalesce(' · previsão da fábrica ' || to_char(o.data_prevista_entrega, 'DD/MM'), '') else 'Previsão de entrega' end || ' · ' || o.status_geral$n$);
  if novo = bloco then raise exception 'remendo 2 da entrega de OP não se aplicou'; end if;
  bloco := novo;
  -- promessa em dias com o carro ainda por chegar segue avisando pela previsão, como sempre (sem data prometida ainda, e a chegada quase nunca é registrada)
  novo := replace(bloco, $a$o.data_prevista_entrega between p_inicio and p_fim$a$, $n$coalesce(o.data_prometida, o.data_prevista_entrega) between p_inicio and p_fim$n$);
  if novo = bloco then raise exception 'remendo 3 da entrega de OP não se aplicou'; end if;
  execute substr(d, 1, i - 1) || novo || substr(d, i + j - 1);

  d := replace(pg_get_functiondef('public.calendario_alvos(date)'::regprocedure), E'\r', '');
  if position('#risco' in d) > 0 then raise exception 'calendario_alvos já tem o aviso de risco'; end if;
  i := length(d) - position(reverse('$function$') in reverse(d)) - length('$function$') + 2;
  if i <= 1 or substr(d, i, length('$function$')) <> '$function$' then raise exception 'calendario_alvos mudou: não achei o fim do corpo'; end if;
  execute substr(d, 1, i - 1) || $ramo$
  union all
  -- entrega em risco: a previsão da fábrica passou da data prometida, que ainda não venceu (a vencida já avisa pelo ramo da entrega).
  -- Um aviso por venda e pessoa (lote de 40 não vira 40 avisos) e só enquanto a fábrica ainda produz (pronta para liberar ou faturada não é risco de produção).
  select u.id, u.nome, 'op_entrega'::text, r.rep::text || '#risco', r.ref,
         'Entrega em risco — ' || case when r.n = 1 then 'OP ' || r.primeira else 'venda ' || r.venda end || coalesce(' · ' || r.cliente, ''),
         null::text, 'crm'::text, (p_hoje - r.ref),
         case when r.n = 1 then 'OP ' || r.primeira else 'Venda ' || r.venda || ' (' || r.n || ' OPs)' end
         || ': a previsão da fábrica (' || to_char(r.previsao, 'DD/MM/YYYY') || ') passou da data prometida ao cliente ('
         || to_char(r.ref, 'DD/MM/YYYY') || '). Fale com a produção ou mude a data prometida, com o motivo.'
    from (
      select (array_agg(o.id order by o.opl))[1] as rep, split_part(o.opl, '/', 1) as venda, min(o.opl) as primeira, count(*) as n, p.ref,
             max(o.data_prevista_entrega) as previsao, max(nullif(trim(o.cliente_nome), '')) as cliente, o.responsavel_comercial_pessoa_id as resp, o.vendedor_pessoa_id as vend
        from public.oples o
        cross join lateral (select coalesce(o.data_prometida, case when o.prometida_dias is not null then o.data_chegada_veiculo + o.prometida_dias end) as ref) p
       where o.excluida_em is null
         and o.status_geral not in ('Faturado', 'Cancelado', 'Cancelada', 'Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial', 'Aguarda Emissao NF', 'Faturado e Disponivel para Entrega')
         and p.ref > p_hoje and o.data_prevista_entrega > p.ref
       group by split_part(o.opl, '/', 1), p.ref, o.responsavel_comercial_pessoa_id, o.vendedor_pessoa_id
    ) r
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and u.id in (r.resp, r.vend)
  -- fim do ramo de risco
$ramo$ || substr(d, i);
end
$remendo$;
