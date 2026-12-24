-- Fiscal F2 (23/12/2026): a validade do certificado digital de cada empresa, avisada no Calendário. Plano local MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md (fora do git).
-- O certificado em si NUNCA entra no nosso banco (fica guardado no emissor, enviado pelo Matheus direto no painel de lá): aqui mora só a DATA em que ele vence, que o Admin informa na tela
-- (e que a função de servidor poderá confirmar quando a conta do emissor existir). Certificado vencido para a emissão e a recepção das notas, por isso o aviso é nosso.
--
-- O que muda:
--  1. emissor_empresa_gravar passa a aceitar `certificado_valido_ate` (data real, de 2020 até 5 anos à frente; vazio limpa). Só o Admin, com o carimbo, como sempre (erro FE005 = data inválida).
--  2. Fonte nova do Calendário, `certificado_vencimento`: um evento no dia do vencimento (calendario_eventos_fiscal, ligada em calendario_eventos_base) e o aviso em ETAPAS, 60, 30 e 7 dias
--     antes (e até 15 dias depois), no painel Avisos, um por etapa (a chave leva a etapa: o "Já cuidei" de uma não cala as outras), pela rotina calendario-avisar de sempre (que não muda).
--     Quem recebe: Admin, Fiscal e Gerente administrativo (a conta de teste nunca). Suposição minha a confirmar com o Matheus: quem deve ser avisado além do Admin.
--  3. calendario_alvos e calendario_eventos_base são alteradas por REMENDO do texto que está no banco (acrescenta um ramo no fim, confere que a âncora aparece uma vez só e não faz nada se o ramo
--     já existe), para não desfazer o que outra sessão tenha acrescentado nelas depois.
-- Nenhuma tabela nova, nenhum dado gravado.

-- ── 1. A configuração aceita a validade do certificado ─────────────────────────────────────────
create or replace function public.emissor_empresa_gravar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.emissor_empresas%rowtype;
  v_amb text;
  v_texto text;
  v_cert date;
begin
  if not (select public.eh_admin()) then raise exception 'FE001: Só o Admin muda a configuração do emissor.'; end if;
  select * into v_e from public.emissor_empresas where empresa = p->>'empresa' for update;
  if not found then raise exception 'FE002: Empresa não cadastrada na configuração do emissor.'; end if;
  if p ? 'atualizado_em' and (p->>'atualizado_em')::timestamptz is distinct from v_e.atualizado_em then
    raise exception 'FE003: Outra pessoa mudou esta configuração antes. Leia de novo.';
  end if;
  v_amb := coalesce(nullif(p->>'ambiente', ''), v_e.ambiente);
  if v_amb not in ('homologacao', 'producao') then raise exception 'FE004: Ambiente inválido.'; end if;
  v_cert := v_e.certificado_valido_ate;
  if p ? 'certificado_valido_ate' then
    v_texto := nullif(btrim(coalesce(p->>'certificado_valido_ate', '')), '');
    if v_texto is null then
      v_cert := null;
    else
      if v_texto !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'FE005: A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';
      end if;
      begin v_cert := v_texto::date;
      exception when others then raise exception 'FE005: A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';
      end;
      if v_cert < date '2020-01-01' or v_cert > (now() at time zone 'America/Sao_Paulo')::date + 1830 then
        raise exception 'FE005: A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';
      end if;
    end if;
  end if;
  update public.emissor_empresas set
    ambiente = v_amb,
    receber = case when v_amb <> v_e.ambiente then false when p ? 'receber' then coalesce((p->>'receber')::boolean, false) else v_e.receber end,
    ciencia_automatica = case when p ? 'ciencia_automatica' then coalesce((p->>'ciencia_automatica')::boolean, false) else v_e.ciencia_automatica end,
    versao_lida = case when v_amb <> v_e.ambiente then 0 else v_e.versao_lida end,
    certificado_valido_ate = v_cert,
    atualizado_em = now(), atualizado_por_id = (select public.usuario_atual_id())
  where empresa = v_e.empresa returning * into v_e;
  return to_jsonb(v_e);
end $$;

-- ── 2. O evento do Calendário ───────────────────────────────────────────────────────────────────
-- Um evento por empresa, no dia em que o certificado vence. `alerta` é falso de propósito: o aviso em etapas (60, 30 e 7 dias antes) sai de calendario_alvos, que olha para a frente.
create or replace function public.calendario_eventos_fiscal(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select 'certificado_vencimento'::text, e.empresa, e.certificado_valido_ate, null::time,
         'Vence o certificado digital da ' || e.empresa,
         'Sem ele a empresa não recebe nem emite notas. Envie o novo no painel do emissor e atualize a validade em Fiscal › Notas de entrada.',
         null::text, '{}'::text[], '{}'::text[], array['Admin', 'Fiscal', 'Gerente administrativo']::text[], 'fiscal'::text,
         false, false,
         jsonb_build_object('empresa', e.empresa, 'ambiente', e.ambiente)
    from public.emissor_empresas e
   where e.certificado_valido_ate between p_inicio and p_fim
$$;
revoke all on function public.calendario_eventos_fiscal(date, date) from public, anon, authenticated;

-- ── 3. Os dois remendos (base do Calendário e alvos do aviso) ──────────────────────────────────
do $remendo$
declare
  d text; n int;
  ancora_base constant text := E'  select * from public.calendario_eventos_pcp(p_inicio, p_fim)\n';
  ancora_alvos constant text := E'   where a.qtd > 0\n';
  ramo text;
begin
  -- a base do Calendário: mais uma fonte no fim da união
  d := pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure);
  if position('calendario_eventos_fiscal' in d) = 0 then
    n := (length(d) - length(replace(d, ancora_base, ''))) / length(ancora_base);
    if n <> 1 then raise exception 'A âncora de calendario_eventos_base mudou (% ocorrências): refaça o remendo à mão.', n; end if;
    d := replace(d, ancora_base, ancora_base || E'  union all\n  select * from public.calendario_eventos_fiscal(p_inicio, p_fim)\n');
    execute d;
  end if;

  -- os alvos do aviso: o ramo do certificado, no fim da união
  d := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  if position('certificado_vencimento' in d) = 0 then
    n := (length(d) - length(replace(d, ancora_alvos, ''))) / length(ancora_alvos);
    if n <> 1 then raise exception 'A âncora de calendario_alvos mudou (% ocorrências): refaça o remendo à mão.', n; end if;
    ramo := $ramo$  union all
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
    d := replace(d, ancora_alvos, ancora_alvos || ramo);
    execute d;
  end if;
end
$remendo$;
