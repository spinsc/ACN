-- Desfaz comercial_data_prometida.sql. VOLTE O CÓDIGO ANTES: a tela nova lê data_prometida e chama op_prometida_gravar e op_retomar com p_somar_prometida.
-- As colunas data_prometida e prometida_dias FICAM (regra do projeto: não se apaga dado); sem os gatilhos elas param de ser preenchidas.

set local lock_timeout = '3s';

do $desfaz$
declare d text; i int; j int; f int;
begin
  -- Calendário: tira o ramo de risco e devolve a entrega de OP à previsão da fábrica
  d := replace(pg_get_functiondef('public.calendario_alvos(date)'::regprocedure), E'\r', '');
  i := position(E'\n  union all\n  -- entrega em risco:' in d);
  f := position('  -- fim do ramo de risco' in d);   -- corta só o ramo: o que outra migração acrescentou depois fica
  if i > 0 and f > i then
    execute substr(d, 1, i - 1) || E'\n' || substr(d, f + length('  -- fim do ramo de risco') + 1);
  end if;

  d := replace(pg_get_functiondef('public.calendario_eventos_base_1(date,date)'::regprocedure), E'\r', '');
  d := replace(d, $n$coalesce(o.data_prometida, o.data_prevista_entrega), null::time,$n$, $a$o.data_prevista_entrega, null::time,$a$);
  d := replace(d, $n$case when o.data_prometida is not null then 'Prometida ao cliente' || coalesce(' · previsão da fábrica ' || to_char(o.data_prevista_entrega, 'DD/MM'), '') else 'Previsão de entrega' end || ' · ' || o.status_geral$n$,
    $a$'Previsão de entrega · ' || o.status_geral$a$);
  d := replace(d, $n$coalesce(o.data_prometida, o.data_prevista_entrega) between p_inicio and p_fim$n$, $a$o.data_prevista_entrega between p_inicio and p_fim$a$);
  execute d;
end
$desfaz$;

drop trigger if exists oples_prometida_preencher on public.oples;
drop trigger if exists oples_prometida_chegada on public.oples;
drop trigger if exists oples_prometida_sem_carro on public.oples;
drop trigger if exists oples_prometida_segurar on public.oples;
drop function if exists public.oples_prometida_preencher();
drop function if exists public.oples_prometida_chegada();
drop function if exists public.oples_prometida_sem_carro();
drop function if exists public.oples_prometida_segurar();
drop function if exists public.op_prometida_gravar(uuid, date, integer, text, date, integer);

-- op_retomar de antes (07/12/2026, op_pausa_comercial.sql)
drop function if exists public.op_retomar(uuid[], text, boolean);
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
revoke all on function public.op_retomar(uuid[], text) from public, anon;
grant execute on function public.op_retomar(uuid[], text) to authenticated;
drop function if exists public.op_prometida_texto(date, integer);
