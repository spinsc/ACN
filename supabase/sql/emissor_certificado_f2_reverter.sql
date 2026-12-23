-- Reverte a F2 do emissor (validade do certificado no Calendário). NÃO apaga as datas já informadas (a coluna certificado_valido_ate fica, como na F1).
-- Tira o ramo do certificado de calendario_alvos, a fonte de calendario_eventos_base, apaga calendario_eventos_fiscal e devolve emissor_empresa_gravar ao texto da F1 (sem a validade).
-- As menções "calendario" do certificado que estiverem abertas são resolvidas pela própria rotina na próxima rodada (deixam de existir nos alvos).
do $reverte$
declare
  d text;
  ancora_base constant text := E'  union all\n  select * from public.calendario_eventos_fiscal(p_inicio, p_fim)\n';
  ramo text := $ramo$  union all
  select u.id, u.nome, 'certificado_vencimento'::text, e.empresa || '#' || et.etapa, e.certificado_valido_ate,
         'Certificado digital da ' || e.empresa,
         null::text, 'fiscal'::text, (p_hoje - e.certificado_valido_ate),
         'O certificado digital da ' || e.empresa
         || case
              when e.certificado_valido_ate < p_hoje then ' venceu em ' || to_char(e.certificado_valido_ate, 'DD/MM/YYYY') || ' (há ' || (p_hoje - e.certificado_valido_ate) || case when p_hoje - e.certificado_valido_ate = 1 then ' dia).' else ' dias).' end
              when e.certificado_valido_ate = p_hoje then ' vence hoje (' || to_char(e.certificado_valido_ate, 'DD/MM/YYYY') || ').'
              else ' vence em ' || (e.certificado_valido_ate - p_hoje) || case when e.certificado_valido_ate - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(e.certificado_valido_ate, 'DD/MM/YYYY') || ').'
            end
         || ' Sem ele a empresa não recebe nem emite notas: renove o certificado, envie o novo no painel do emissor e atualize a validade em Fiscal › Notas de entrada.'
    from public.emissor_empresas e
    cross join lateral (select coalesce(min(d) filter (where d >= e.certificado_valido_ate - p_hoje), min(d)) as etapa from unnest(array[7, 30, 60]) d) et
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and u.perfil in ('Admin', 'Fiscal', 'Gerente administrativo')
   where e.certificado_valido_ate between p_hoje - 15 and p_hoje + 60
$ramo$;
begin
  d := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  if position(ramo in d) > 0 then execute replace(d, ramo, ''); end if;
  d := pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure);
  if position(ancora_base in d) > 0 then execute replace(d, ancora_base, ''); end if;
end
$reverte$;
drop function if exists public.calendario_eventos_fiscal(date, date);

create or replace function public.emissor_empresa_gravar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.emissor_empresas%rowtype;
  v_amb text;
begin
  if not (select public.eh_admin()) then raise exception 'FE001: Só o Admin muda a configuração do emissor.'; end if;
  select * into v_e from public.emissor_empresas where empresa = p->>'empresa' for update;
  if not found then raise exception 'FE002: Empresa não cadastrada na configuração do emissor.'; end if;
  if p ? 'atualizado_em' and (p->>'atualizado_em')::timestamptz is distinct from v_e.atualizado_em then
    raise exception 'FE003: Outra pessoa mudou esta configuração antes. Leia de novo.';
  end if;
  v_amb := coalesce(nullif(p->>'ambiente', ''), v_e.ambiente);
  if v_amb not in ('homologacao', 'producao') then raise exception 'FE004: Ambiente inválido.'; end if;
  update public.emissor_empresas set
    ambiente = v_amb,
    receber = case when v_amb <> v_e.ambiente then false when p ? 'receber' then coalesce((p->>'receber')::boolean, false) else v_e.receber end,
    ciencia_automatica = case when p ? 'ciencia_automatica' then coalesce((p->>'ciencia_automatica')::boolean, false) else v_e.ciencia_automatica end,
    versao_lida = case when v_amb <> v_e.ambiente then 0 else v_e.versao_lida end,
    atualizado_em = now(), atualizado_por_id = (select public.usuario_atual_id())
  where empresa = v_e.empresa returning * into v_e;
  return to_jsonb(v_e);
end $$;
