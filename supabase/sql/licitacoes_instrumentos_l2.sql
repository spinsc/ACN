-- Licitações L2 (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): o instrumento (ata de registro de preços ou contrato) de uma licitação ganha, e o alerta de vigência no Calendário.
--
-- O que muda no banco:
--  1) `licitacao_instrumentos`: uma licitação pode ter VÁRIOS instrumentos (decisão do usuário, 30/11/2026); número único dentro da licitação (sem diferença de maiúscula nem espaço nas pontas).
--     Nada se apaga: a chave para a licitação é `on delete restrict` (regra 5 do projeto) e quem encerra o instrumento muda a situação, não apaga a linha.
--  2) `licitacao_instrumentos_valores`: o dinheiro (valor global) em tabela-irmã de acesso restrito (política `etapa17_valores`: aba Licitações E "Ver valores"), como no plano de ver valores.
--  3) QUEM GRAVA É A FUNÇÃO `licitacao_instrumento_gravar` (tudo ou nada, confere a situação de antes por `atualizado_em`, deixa histórico, identidade pela `uid_efetivo()`): as duas tabelas só têm
--     política de leitura. Tela nova de instrumento grava por ela, nunca por `insert` ou `update` direto.
--  4) Calendário integrado: a vigência (`vigencia_fim`) vira um ramo novo da base (`calendario_eventos_contratos`, só aparece no calendário) e a rotina `calendario_alvos` ganha o aviso de
--     vencimento (de 60 dias antes até 15 dias depois da data, UM aviso por instrumento, para o perfil Licitações e Gerente de Licitações e para a pessoa responsável, se houver).
--     Decisão da gerente (30/11/2026): o aviso vai ao perfil do setor, não a uma pessoa; o responsável por instrumento é opcional.
-- Reverter: licitacoes_instrumentos_l2_reverter.sql. Teste (tudo desfeito): licitacoes_instrumentos_l2_teste.sql.
set local lock_timeout = '3s';

-- 1) o instrumento ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_instrumentos (
  id uuid primary key default gen_random_uuid(),
  licitacao_id uuid not null references public.licitacoes(id) on delete restrict,
  tipo text not null check (tipo in ('ata_srp', 'contrato')),
  numero text not null check (btrim(numero) <> ''),
  orgao_gerenciador text,
  esfera text check (esfera is null or esfera in ('federal', 'estadual', 'municipal')),
  aceita_adesao boolean not null default false,          -- só vale para a ata: aceita adesão ("carona") de outros órgãos
  empresa text not null check (empresa in ('ACN', 'Detech')),   -- decisão de 30/11/2026: o instrumento herda da licitação UMA vez e passa a mandar
  data_assinatura date,
  vigencia_inicio date,
  vigencia_fim date not null,                            -- na L4 vira "a última prorrogação vigente" (aditivo de prazo); até lá se edita direto
  prorrogavel boolean not null default false,
  prazo_entrega_dias integer check (prazo_entrega_dias is null or prazo_entrega_dias >= 0),
  prazo_entrega_unidade text check (prazo_entrega_unidade is null or prazo_entrega_unidade in ('corridos', 'uteis')),   -- a gerente preenche à mão, às vezes em dias corridos e às vezes em úteis
  prazo_entrega_regra text,                              -- a regra do edital em texto ("até 50 un: 180 dias; +30 a cada 20 un"): o prazo NÃO é só um número
  fluxo_entrega text,
  destino_cidade text,
  destino_uf text,
  destino_cep text,
  limite_adesao_pct numeric(7,2) check (limite_adesao_pct is null or (limite_adesao_pct >= 0 and limite_adesao_pct <= 1000)),   -- parâmetros editáveis: só AVISAM, nunca bloqueiam (decisão da gerente)
  limite_adesoes_total_x numeric(7,2) check (limite_adesoes_total_x is null or limite_adesoes_total_x >= 0),
  situacao text not null default 'em_vigor' check (situacao in ('em_vigor', 'suspenso', 'encerrado')),   -- "encerrando" é calculado pela vigência; nada vira "encerrado" sozinho (decisão da gerente)
  responsavel_nome text,                                 -- opcional: sem ele o aviso vai só ao perfil Licitações
  observacao text,
  historico jsonb not null default '[]'::jsonb,
  criado_por text,
  criado_por_nome text,
  criado_em timestamptz not null default now(),
  atualizado_por_nome text,
  atualizado_em timestamptz not null default now()
);
create unique index if not exists licitacao_instrumentos_numero_un on public.licitacao_instrumentos (licitacao_id, lower(btrim(numero)));
create index if not exists licitacao_instrumentos_licitacao_idx on public.licitacao_instrumentos (licitacao_id);
create index if not exists licitacao_instrumentos_vigencia_idx on public.licitacao_instrumentos (vigencia_fim) where situacao <> 'encerrado';

create table if not exists public.licitacao_instrumentos_valores (
  instrumento_id uuid primary key references public.licitacao_instrumentos(id) on delete restrict,
  valor_global numeric(16, 2) check (valor_global is null or valor_global >= 0),
  atualizado_em timestamptz not null default now()
);

alter table public.licitacao_instrumentos enable row level security;
alter table public.licitacao_instrumentos_valores enable row level security;
drop policy if exists etapa17_le on public.licitacao_instrumentos;
create policy etapa17_le on public.licitacao_instrumentos for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
drop policy if exists etapa17_valores on public.licitacao_instrumentos_valores;
create policy etapa17_valores on public.licitacao_instrumentos_valores for select to authenticated
  using (((select public.tem_alguma_aba(array['licitacoes'])) and (select public.pode_ver_valores())));
-- o Supabase dá escrita por padrão: aqui só a função grava
revoke all on public.licitacao_instrumentos, public.licitacao_instrumentos_valores from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.licitacao_instrumentos, public.licitacao_instrumentos_valores from authenticated;

-- as colunas de pessoa (criado_por, criado_por_nome, responsavel_nome, atualizado_por_nome) ganham o ID ao lado e o gatilho que acompanha o renome (PLANO_USUARIOS_POR_ID)
select public.pessoa_aplicar_lote(array['licitacao_instrumentos']);

-- 2) quem grava ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
create or replace function public.licitacao_instrumento_gravar(p_id uuid, p_dados jsonb, p_atualizado_em timestamptz default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  u record; antes public.licitacao_instrumentos%rowtype; novo public.licitacao_instrumentos%rowtype; lic record;
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  autor text; mudou text[] := '{}'; agora timestamptz := now(); inserindo boolean := (p_id is null);
  ve_valores boolean; valor_antes numeric; valor_novo numeric; valor_mudou boolean := false; entrada jsonb;
begin
  select u2.id, u2.nome, u2.email, u2.perfil into u from public.auth_usuarios u2 where u2.auth_id = public.uid_efetivo() and coalesce(u2.ativo, false) limit 1;
  if u.id is null or not (select public.tem_alguma_aba(array['licitacoes'])) then
    return jsonb_build_object('ok', false, 'codigo', 'LI000', 'erro', 'Você não tem acesso às Licitações para gravar uma ata ou contrato.');
  end if;
  autor := case when auth.uid() is distinct from public.uid_efetivo()
                then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                else u.nome end;
  ve_valores := (select public.pode_ver_valores());

  if inserindo then
    -- uma licitação nova de instrumento: só Vencida (ou Finalizada, o outro desfecho de quem ganhou) tem ata ou contrato
    select l.id, l.status, l.faturamento_empresa into lic from public.licitacoes l where l.id = nullif(d->>'licitacao_id', '')::uuid;
    if lic.id is null then return jsonb_build_object('ok', false, 'codigo', 'LI001', 'erro', 'Não achei a licitação deste instrumento.'); end if;
    if lic.status not in ('Vencida', 'Finalizada') then
      return jsonb_build_object('ok', false, 'codigo', 'LI003', 'erro', 'Só uma licitação Vencida (ou Finalizada) tem ata ou contrato; esta está "' || lic.status || '".');
    end if;
    novo.id := gen_random_uuid(); novo.licitacao_id := lic.id; novo.situacao := 'em_vigor'; novo.aceita_adesao := false; novo.prorrogavel := false;
    novo.historico := '[]'::jsonb; novo.criado_em := agora;
  else
    select * into antes from public.licitacao_instrumentos where id = p_id for update;
    if antes.id is null then return jsonb_build_object('ok', false, 'codigo', 'LI001', 'erro', 'Não achei esta ata ou contrato (talvez a lista esteja antiga).', 'reler', true); end if;
    if p_atualizado_em is not null and antes.atualizado_em <> p_atualizado_em then
      return jsonb_build_object('ok', false, 'codigo', 'LI002', 'erro', 'Outra pessoa mexeu nesta ata ou contrato depois que você abriu. Releia e faça de novo.', 'reler', true);
    end if;
    novo := antes;
  end if;

  begin
    if d ? 'tipo' then novo.tipo := nullif(btrim(d->>'tipo'), ''); end if;
    if d ? 'numero' then novo.numero := btrim(coalesce(d->>'numero', '')); end if;
    if d ? 'orgao_gerenciador' then novo.orgao_gerenciador := nullif(btrim(d->>'orgao_gerenciador'), ''); end if;
    if d ? 'esfera' then novo.esfera := nullif(btrim(d->>'esfera'), ''); end if;
    if d ? 'aceita_adesao' then novo.aceita_adesao := coalesce((d->>'aceita_adesao')::boolean, false); end if;
    if d ? 'empresa' then novo.empresa := case lower(btrim(coalesce(d->>'empresa', ''))) when 'acn' then 'ACN' when 'detech' then 'Detech' else null end; end if;
    if d ? 'data_assinatura' then novo.data_assinatura := nullif(btrim(d->>'data_assinatura'), '')::date; end if;
    if d ? 'vigencia_inicio' then novo.vigencia_inicio := nullif(btrim(d->>'vigencia_inicio'), '')::date; end if;
    if d ? 'vigencia_fim' then novo.vigencia_fim := nullif(btrim(d->>'vigencia_fim'), '')::date; end if;
    if d ? 'prorrogavel' then novo.prorrogavel := coalesce((d->>'prorrogavel')::boolean, false); end if;
    if d ? 'prazo_entrega_dias' then novo.prazo_entrega_dias := nullif(btrim(d->>'prazo_entrega_dias'), '')::integer; end if;
    if d ? 'prazo_entrega_unidade' then novo.prazo_entrega_unidade := nullif(btrim(d->>'prazo_entrega_unidade'), ''); end if;
    if d ? 'prazo_entrega_regra' then novo.prazo_entrega_regra := nullif(btrim(d->>'prazo_entrega_regra'), ''); end if;
    if d ? 'fluxo_entrega' then novo.fluxo_entrega := nullif(btrim(d->>'fluxo_entrega'), ''); end if;
    if d ? 'destino_cidade' then novo.destino_cidade := nullif(btrim(d->>'destino_cidade'), ''); end if;
    if d ? 'destino_uf' then novo.destino_uf := upper(nullif(btrim(d->>'destino_uf'), '')); end if;
    if d ? 'destino_cep' then novo.destino_cep := nullif(btrim(d->>'destino_cep'), ''); end if;
    if d ? 'limite_adesao_pct' then novo.limite_adesao_pct := nullif(btrim(d->>'limite_adesao_pct'), '')::numeric; end if;
    if d ? 'limite_adesoes_total_x' then novo.limite_adesoes_total_x := nullif(btrim(d->>'limite_adesoes_total_x'), '')::numeric; end if;
    if d ? 'situacao' then novo.situacao := nullif(btrim(d->>'situacao'), ''); end if;
    if d ? 'responsavel_nome' then novo.responsavel_nome := nullif(btrim(d->>'responsavel_nome'), ''); end if;
    if d ? 'observacao' then novo.observacao := nullif(btrim(d->>'observacao'), ''); end if;

    -- as regras que a tela também confere (o banco não confia na tela)
    if novo.tipo is null or novo.tipo not in ('ata_srp', 'contrato') then return jsonb_build_object('ok', false, 'codigo', 'LI010', 'erro', 'Diga se é ata de registro de preços ou contrato.'); end if;
    if novo.numero is null or novo.numero = '' then return jsonb_build_object('ok', false, 'codigo', 'LI011', 'erro', 'O número da ata ou do contrato é obrigatório.'); end if;
    if novo.empresa is null then return jsonb_build_object('ok', false, 'codigo', 'LI012', 'erro', 'Diga qual empresa fatura: ACN ou Detech.'); end if;
    if novo.vigencia_fim is null then return jsonb_build_object('ok', false, 'codigo', 'LI013', 'erro', 'O fim da vigência é obrigatório: é com ele que o sistema avisa o vencimento.'); end if;
    if novo.vigencia_inicio is not null and novo.vigencia_fim < novo.vigencia_inicio then return jsonb_build_object('ok', false, 'codigo', 'LI014', 'erro', 'O fim da vigência é antes do início.'); end if;
    if novo.destino_uf is not null and novo.destino_uf !~ '^[A-Z]{2}$' then return jsonb_build_object('ok', false, 'codigo', 'LI015', 'erro', 'A UF do destino tem duas letras.'); end if;
    if novo.prazo_entrega_dias is not null and novo.prazo_entrega_unidade is null then novo.prazo_entrega_unidade := 'corridos'; end if;

    -- o dinheiro só se grava (e só se lê) com "Ver valores"; quem não vê não altera nem ele sabe que existe
    if d ? 'valor_global' and ve_valores then
      valor_novo := nullif(btrim(d->>'valor_global'), '')::numeric;
      if valor_novo is not null and valor_novo < 0 then return jsonb_build_object('ok', false, 'codigo', 'LI016', 'erro', 'O valor global não pode ser negativo.'); end if;
      select v.valor_global into valor_antes from public.licitacao_instrumentos_valores v where v.instrumento_id = coalesce(p_id, novo.id);
      valor_mudou := valor_novo is distinct from valor_antes;
    end if;

    if not inserindo then
      if novo.tipo is distinct from antes.tipo then mudou := array_append(mudou, 'tipo'); end if;
      if novo.numero is distinct from antes.numero then mudou := array_append(mudou, 'número'); end if;
      if novo.orgao_gerenciador is distinct from antes.orgao_gerenciador then mudou := array_append(mudou, 'órgão gerenciador'); end if;
      if novo.esfera is distinct from antes.esfera then mudou := array_append(mudou, 'esfera'); end if;
      if novo.aceita_adesao is distinct from antes.aceita_adesao then mudou := array_append(mudou, 'aceita adesão'); end if;
      if novo.empresa is distinct from antes.empresa then mudou := array_append(mudou, 'empresa que fatura'); end if;
      if novo.data_assinatura is distinct from antes.data_assinatura then mudou := array_append(mudou, 'data de assinatura'); end if;
      if novo.vigencia_inicio is distinct from antes.vigencia_inicio then mudou := array_append(mudou, 'início da vigência'); end if;
      if novo.vigencia_fim is distinct from antes.vigencia_fim then mudou := array_append(mudou, 'fim da vigência'); end if;
      if novo.prorrogavel is distinct from antes.prorrogavel then mudou := array_append(mudou, 'prorrogável'); end if;
      if novo.prazo_entrega_dias is distinct from antes.prazo_entrega_dias or novo.prazo_entrega_unidade is distinct from antes.prazo_entrega_unidade
         or novo.prazo_entrega_regra is distinct from antes.prazo_entrega_regra then mudou := array_append(mudou, 'prazo de entrega'); end if;
      if novo.fluxo_entrega is distinct from antes.fluxo_entrega then mudou := array_append(mudou, 'fluxo de entrega'); end if;
      if novo.destino_cidade is distinct from antes.destino_cidade or novo.destino_uf is distinct from antes.destino_uf or novo.destino_cep is distinct from antes.destino_cep then mudou := array_append(mudou, 'destino'); end if;
      if novo.limite_adesao_pct is distinct from antes.limite_adesao_pct or novo.limite_adesoes_total_x is distinct from antes.limite_adesoes_total_x then mudou := array_append(mudou, 'limites de adesão'); end if;
      if novo.situacao is distinct from antes.situacao then mudou := array_append(mudou, 'situação'); end if;
      if novo.responsavel_nome is distinct from antes.responsavel_nome then mudou := array_append(mudou, 'responsável'); end if;
      if novo.observacao is distinct from antes.observacao then mudou := array_append(mudou, 'observação'); end if;
      if valor_mudou then mudou := array_append(mudou, 'valor global'); end if;
      if array_length(mudou, 1) is null then
        return jsonb_build_object('ok', true, 'id', antes.id, 'atualizado_em', antes.atualizado_em, 'sem_mudanca', true);
      end if;
    end if;

    entrada := jsonb_build_object('em', agora, 'por', autor, 'acao', case when inserindo then 'criado' else 'editado' end)
      || case when inserindo then '{}'::jsonb else jsonb_build_object('campos', to_jsonb(mudou)) end
      || case when not inserindo and novo.situacao is distinct from antes.situacao then jsonb_build_object('situacao_de', antes.situacao, 'situacao_para', novo.situacao) else '{}'::jsonb end;
    novo.historico := coalesce(novo.historico, '[]'::jsonb) || jsonb_build_array(entrada);
    novo.atualizado_em := agora;
    novo.atualizado_por_nome := autor;

    if inserindo then
      novo.criado_por := u.email; novo.criado_por_nome := autor;
      insert into public.licitacao_instrumentos select novo.*;
    else
      update public.licitacao_instrumentos t set
        tipo = novo.tipo, numero = novo.numero, orgao_gerenciador = novo.orgao_gerenciador, esfera = novo.esfera, aceita_adesao = novo.aceita_adesao, empresa = novo.empresa,
        data_assinatura = novo.data_assinatura, vigencia_inicio = novo.vigencia_inicio, vigencia_fim = novo.vigencia_fim, prorrogavel = novo.prorrogavel,
        prazo_entrega_dias = novo.prazo_entrega_dias, prazo_entrega_unidade = novo.prazo_entrega_unidade, prazo_entrega_regra = novo.prazo_entrega_regra,
        fluxo_entrega = novo.fluxo_entrega, destino_cidade = novo.destino_cidade, destino_uf = novo.destino_uf, destino_cep = novo.destino_cep,
        limite_adesao_pct = novo.limite_adesao_pct, limite_adesoes_total_x = novo.limite_adesoes_total_x, situacao = novo.situacao,
        responsavel_nome = novo.responsavel_nome, observacao = novo.observacao, historico = novo.historico, atualizado_em = novo.atualizado_em, atualizado_por_nome = novo.atualizado_por_nome
       where t.id = antes.id;
    end if;
    if d ? 'valor_global' and ve_valores and (inserindo or valor_mudou) then
      insert into public.licitacao_instrumentos_valores (instrumento_id, valor_global, atualizado_em) values (novo.id, valor_novo, agora)
        on conflict (instrumento_id) do update set valor_global = excluded.valor_global, atualizado_em = excluded.atualizado_em;
    end if;
    return jsonb_build_object('ok', true, 'id', novo.id, 'atualizado_em', agora);
  exception
    when unique_violation then return jsonb_build_object('ok', false, 'codigo', 'LI020', 'erro', 'Já existe uma ata ou contrato com este número nesta licitação.');
    when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'codigo', 'LI021', 'erro', 'Algum campo veio num formato que não entendi (data, número ou tipo). Confira e tente de novo.');
    when check_violation then return jsonb_build_object('ok', false, 'codigo', 'LI022', 'erro', 'Algum valor está fora do que o cadastro aceita (esfera, prazo, limite ou situação). Confira e tente de novo.');
  end;
end
$f$;
revoke all on function public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_instrumento_gravar(uuid, jsonb, timestamptz) to authenticated;

-- 3) Calendário integrado: a vigência -------------------------------------------------------------------------------------------------------------------------------------------------
-- O ramo da base só põe a DATA no calendário (alerta = falso): quem avisa é a rotina `calendario_alvos` (abaixo), que olha o instrumento direto, de 60 dias antes a 15 dias depois do fim.
create or replace function public.calendario_eventos_contratos(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select 'contrato_vigencia'::text, i.id::text, i.vigencia_fim, null::time,
         (case i.tipo when 'ata_srp' then 'Fim da vigência da ata' else 'Fim da vigência do contrato' end) || ' — ' || i.numero,
         coalesce(nullif(i.orgao_gerenciador, ''), l.nome_projeto, '') || case when i.situacao = 'suspenso' then ' · suspenso' else '' end,
         i.responsavel_nome,
         array_remove(array[public.cal_nome(ru.email)], null),
         array_remove(array[public.cal_nome(i.responsavel_nome)], null),
         array['Licitações', 'Gerente de Licitações']::text[],
         'licitacoes'::text,
         i.situacao = 'encerrado',
         false,
         jsonb_build_object('tipo', i.tipo, 'situacao', i.situacao, 'licitacao_id', i.licitacao_id, 'numero', i.numero)
    from public.licitacao_instrumentos i
    join public.licitacoes l on l.id = i.licitacao_id
    left join public.auth_usuarios ru on ru.id = i.responsavel_nome_pessoa_id
   where i.vigencia_fim between p_inicio and p_fim;
$function$;
revoke all on function public.calendario_eventos_contratos(date, date) from public, anon, authenticated;

create or replace function public.calendario_eventos_base(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select * from public.calendario_eventos_base_1(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_mais(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_terceiros(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_ponto(p_inicio, p_fim)
  union all
  select * from public.calendario_eventos_contratos(p_inicio, p_fim)
$function$;

-- calendario_alvos: o corpo de antes, sem mexer em nada, mais UM ramo novo no fim (o aviso de vigência de cada instrumento em vigor)
create or replace function public.calendario_alvos(p_hoje date)
returns table(usuario_id uuid, usuario_nome text, fonte text, ref_id text, dia date, titulo text, detalhe text, aba_destino text, dias_atraso integer, texto_pronto text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  with x as (
    select u.id as uid, u.nome as unome, b.fonte, b.ref_id, b.dia, b.titulo, b.detalhe,
           case b.fonte
             when 'crm_retorno' then 'crm' when 'crm_limite' then 'crm' when 'op_entrega' then 'crm' when 'telecom_retorno' then 'telecom'
             when 'licitacao' then 'licitacoes' when 'demanda_avulsa' then 'ajustes' when 'demanda_etapa' then 'ajustes' when 'sac_prazo' then 'sac' when 'sac_chegada_veiculo' then 'sac'
             when 'desenvolvimento_etapa' then 'engenharia'
             when 'op_chegada_veiculo' then 'almoxarifado'
             when 'vistoria_retorno' then 'vistorias' when 'compra_entrega' then 'compras' when 'tarefa_financeiro' then 'financeiro' when 'agendamento' then 'producao'
             when 'terceiro_servico' then 'terceiros' when 'ponto_dia' then 'rh'
             else 'calendario' end as aba,
           (p_hoje - b.dia) as atraso,
           array_position(array['esclarecimentos', 'proposta', 'analise', 'disputa'], split_part(b.ref_id, '#', 2)) as ordem
      from public.calendario_eventos_base(p_hoje - 15, p_hoje) b
      join public.auth_usuarios u
        on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
       and (lower(trim(u.email)) = any (b.emails) or lower(trim(u.nome)) = any (b.nomes) or u.perfil = any (b.perfis))
     where b.alerta and not b.concluido
  )
  select x.uid, x.unome, x.fonte, x.ref_id, x.dia, x.titulo, x.detalhe, x.aba, x.atraso, null::text
    from x where x.fonte <> 'licitacao'
  union all
  select x.uid, x.unome, 'licitacao', split_part(x.ref_id, '#', 1), max(x.dia),
         max(substr(x.titulo, strpos(x.titulo, ' — ') + 3)),
         null::text, 'licitacoes', (p_hoje - max(x.dia)),
         'Licitação ' || max(substr(x.titulo, strpos(x.titulo, ' — ') + 3))
         || case
              when count(*) filter (where x.dia < p_hoje) > 0 then
                ' em andamento com a data vencida ('
                || string_agg(lower(split_part(x.titulo, ' — ', 1)) || ' ' || to_char(x.dia, 'DD/MM'), ', ' order by x.dia, x.ordem) filter (where x.dia < p_hoje)
                || '). Manter atualizada.'
                || coalesce(' Hoje: ' || string_agg(lower(split_part(x.titulo, ' — ', 1)), ', ' order by x.ordem) filter (where x.dia = p_hoje) || '.', '')
              else
                ' tem data hoje: ' || string_agg(lower(split_part(x.titulo, ' — ', 1)), ', ' order by x.ordem) || '.'
            end
    from x where x.fonte = 'licitacao'
   group by x.uid, x.unome, split_part(x.ref_id, '#', 1)
  union all
  -- L2 (30/11/2026): fim de vigência de ata ou contrato em vigor: avisa de 60 dias antes até 15 dias depois (o mesmo limite de atraso das outras datas); a chave do aviso é `contrato_vigencia:<id>:<fim da vigência>`,
  -- então "Já cuidei" vale até a data mudar (prorrogação). Vai ao perfil Licitações e Gerente de Licitações (decisão da gerente) e, se houver, à pessoa responsável.
  select u.id, u.nome, 'contrato_vigencia'::text, i.id::text, i.vigencia_fim,
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero,
         null::text, 'licitacoes'::text, (p_hoje - i.vigencia_fim),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero
         || case
              when i.vigencia_fim < p_hoje then ' venceu em ' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ' (há ' || (p_hoje - i.vigencia_fim) || case when p_hoje - i.vigencia_fim = 1 then ' dia).' else ' dias).' end
              when i.vigencia_fim = p_hoje then ' vence hoje (' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
              else ' vence em ' || (i.vigencia_fim - p_hoje) || case when i.vigencia_fim - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
            end
         || ' Confira a vigência: prorrogue ou encerre.'
    from public.licitacao_instrumentos i
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where i.situacao = 'em_vigor' and i.vigencia_fim between p_hoje - 15 and p_hoje + 60
$function$;
