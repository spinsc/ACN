-- Licitações L5 (01/12/2026, PLANO_LICITACOES_CONTRATOS.md): os AVISOS das atas e dos contratos em etapas, com dois avisos novos e com os dias editáveis.
--
-- Decisões do usuário na abertura da L5 (01/12/2026): (1) entram os quatro: o painel Avisos que diz "Vence em N dias" e o aviso de vigência em etapas, o aviso de nota com pagamento atrasado, o aviso de ata ou
-- contrato que vence sem nenhum empenho e os dias editáveis; (2) a vigência avisa 60, 30 e 7 dias antes do fim (e segue até 15 dias depois), cada etapa com o seu "Já cuidei"; (3) o manual de Contratos e Atas
-- faz parte da fatia.
-- Por quê: até a L4c havia UM aviso de vigência por ata (de 60 dias antes até 15 depois) e DOIS de entrega por empenho; o "Já cuidei" do aviso de vigência calava tudo o que viesse depois, e o painel dizia
-- "Vence hoje" até para o aviso que chega 60 dias antes (o painel é corrigido no código; aqui está o que é do banco).
-- Padrões do módulo mantidos: só a função grava (tudo ou nada, trava por `atualizado_em`, erros LC000 a LC013 em português); o aviso NUNCA leva valor em reais (ele chega a quem não vê valores); a conta
-- de teste nunca recebe aviso; "Já cuidei" cala só a etapa em que a pessoa o marcou.
-- Suposições minhas, a confirmar com a gerente (as perguntas 9 a 12 seguem sem resposta): os dias 60, 30 e 7 (vigência) e 15 e 5 (entrega), 15 dias de aviso depois da data, "sem empenho" a partir de 60 dias
-- antes do fim, "pagamento atrasado" a partir do dia seguinte ao previsto e UM aviso por ata com as notas atrasadas; quem ajusta os dias: o Admin e o Gerente de Licitações.
--
-- O que muda no banco:
--  1) `licitacao_alertas_config` (UMA linha): por aviso, se vale (`*_ativo`) e os dias; a linha nasce com os padrões acima, não se apaga e só a função grava.
--  2) `licitacao_alertas_config_ler()` (quem tem a aba Licitações; diz se a pessoa pode ajustar) e `licitacao_alertas_config_gravar(dados, carimbo)` (Admin e Gerente de Licitações), mais três ajudantes internos.
--  3) `calendario_alvos(date)` (a rotina das 8h, `calendario-avisar`): a vigência e a entrega em ETAPAS pelos dias da configuração (a chave do aviso leva a etapa: `<ata>#<etapa>` e `<ata>#<empenho>#<etapa>`),
--     mais `contrato_sem_empenho` (ata ou contrato em vigor sem nenhum empenho ativo, até N dias antes do fim) e `contrato_pagamento` (UM aviso por ata com as notas ativas, sem pagamento, com o previsto vencido).
--     O resto da função é o da L3b.
-- Antes de aplicar: ensaio_de_custo.sql (a função só é chamada pela rotina; a tabela tem uma linha). Reverter: licitacoes_instrumentos_l5_reverter.sql. Teste (tudo desfeito): licitacoes_instrumentos_l5_teste.sql.
set local lock_timeout = '3s';

-- 1) a lista de dias: de 1 a 4 números inteiros, todos entre 1 e o máximo, sem repetir (a tabela confere de novo, por garantia) ---------------------------------------------------------------------------
create or replace function public.licitacao_dias_validos(a integer[], p_maximo integer) returns boolean
language sql immutable parallel safe set search_path to 'public', 'pg_temp' as $f$
  select a is not null and cardinality(a) between 1 and 4
     and not exists (select 1 from unnest(a) x where x is null or x < 1 or x > p_maximo)
     and (select count(distinct x) from unnest(a) x) = cardinality(a)
$f$;

-- 2) a configuração dos avisos: UMA linha -------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.licitacao_alertas_config (
  unica boolean primary key default true check (unica),                                           -- só existe uma linha
  vigencia_ativo boolean not null default true,
  vigencia_dias integer[] not null default '{60,30,7}' check (public.licitacao_dias_validos(vigencia_dias, 365)),   -- quantos dias antes do fim da vigência cada aviso chega
  entrega_ativo boolean not null default true,
  entrega_dias integer[] not null default '{15,5}' check (public.licitacao_dias_validos(entrega_dias, 180)),       -- quantos dias antes da data limite do empenho cada aviso chega
  dias_apos integer not null default 15 check (dias_apos between 0 and 60),                       -- por quantos dias o aviso de vigência e o de entrega seguem DEPOIS da data
  sem_empenho_ativo boolean not null default true,
  sem_empenho_dias integer not null default 60 check (sem_empenho_dias between 1 and 365),        -- a partir de quantos dias antes do fim avisa "vence sem nenhum empenho"
  pagamento_ativo boolean not null default true,
  pagamento_tolerancia_dias integer not null default 0 check (pagamento_tolerancia_dias between 0 and 60),   -- só avisa depois de tantos dias do previsto (0 = no dia seguinte)
  anterior jsonb,                                                                                 -- o que valia antes da última mudança
  atualizado_por_nome text,
  atualizado_em timestamptz not null default now()
);
insert into public.licitacao_alertas_config (unica) values (true) on conflict (unica) do nothing;
comment on table public.licitacao_alertas_config is 'Quando as atas e os contratos avisam (L5): dias da vigência e da entrega, ata sem empenho e pagamento atrasado. Uma linha só; só a função licitacao_alertas_config_gravar grava.';

alter table public.licitacao_alertas_config enable row level security;
drop policy if exists etapa17_le on public.licitacao_alertas_config;
create policy etapa17_le on public.licitacao_alertas_config for select to authenticated using ((select public.tem_alguma_aba(array['licitacoes'])));
-- o Supabase dá escrita por padrão: aqui só a função grava
revoke all on public.licitacao_alertas_config from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.licitacao_alertas_config from authenticated;

-- a coluna de pessoa (atualizado_por_nome) ganha o ID ao lado e o gatilho que acompanha o renome (PLANO_USUARIOS_POR_ID)
select public.pessoa_aplicar_lote(array['licitacao_alertas_config']);

-- a linha única não se apaga (sem ela a rotina de avisos ficaria muda sem dar erro)
create or replace function public.licitacao_alertas_config_nao_apaga() returns trigger language plpgsql set search_path to 'public', 'pg_temp' as $f$
begin
  raise exception 'A configuração dos avisos das atas e dos contratos não se apaga: para voltar aos padrões, grave os dias de novo.';
end $f$;
revoke all on function public.licitacao_alertas_config_nao_apaga() from public, anon, authenticated;
drop trigger if exists licitacao_alertas_config_nao_apaga on public.licitacao_alertas_config;
create trigger licitacao_alertas_config_nao_apaga before delete on public.licitacao_alertas_config for each row execute function public.licitacao_alertas_config_nao_apaga();

-- 3) ajudantes internos (só as funções do banco os chamam) -----------------------------------------------------------------------------------------------------------------------------------------------
-- a configuração como a tela a lê (sem o que é só do banco)
create or replace function public.licitacao_alertas_config_json(c public.licitacao_alertas_config) returns jsonb language sql stable set search_path to 'public', 'pg_temp' as $f$
  select to_jsonb(c) - 'unica' - 'anterior' - 'atualizado_por_nome_pessoa_id'
$f$;
-- uma lista de dias que veio da tela: de 1 a 4 inteiros, entre 1 e o máximo, sem repetir; devolve em ordem decrescente
create or replace function public.licitacao_dias_do_json(p jsonb, p_maximo integer, p_rotulo text) returns integer[]
language plpgsql immutable set search_path to 'public', 'pg_temp' as $f$
declare x jsonb; v integer[] := '{}'; n integer; t text;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) = 0 then
    raise exception '%', 'LC010|Diga pelo menos um dia para o aviso de ' || p_rotulo || ' (por exemplo, 60, 30 e 7).';
  end if;
  if jsonb_array_length(p) > 4 then raise exception '%', 'LC010|Use no máximo 4 dias para o aviso de ' || p_rotulo || '.'; end if;
  for x in select value from jsonb_array_elements(p) loop
    t := btrim(x #>> '{}');
    if jsonb_typeof(x) in ('number', 'string') and t ~ '^[0-9]{1,3}$' then n := t::integer;
    else raise exception '%', 'LC011|Os dias do aviso de ' || p_rotulo || ' são números inteiros (por exemplo, 60, 30 e 7).'; end if;
    if n < 1 or n > p_maximo then raise exception '%', 'LC011|Os dias do aviso de ' || p_rotulo || ' ficam entre 1 e ' || p_maximo || '.'; end if;
    if n = any(v) then raise exception '%', 'LC012|O dia ' || n || ' está repetido no aviso de ' || p_rotulo || '.'; end if;
    v := v || n;
  end loop;
  return (select array_agg(d order by d desc) from unnest(v) d);
end $f$;
-- um número inteiro avulso (dias depois da data, dias do "sem empenho", tolerância do pagamento)
create or replace function public.licitacao_inteiro_do_json(p jsonb, p_minimo integer, p_maximo integer, p_rotulo text) returns integer
language plpgsql immutable set search_path to 'public', 'pg_temp' as $f$
declare t text := btrim(p #>> '{}');
begin
  if p is null or jsonb_typeof(p) not in ('number', 'string') or t is null or t !~ '^[0-9]{1,3}$' or t::integer < p_minimo or t::integer > p_maximo then
    raise exception '%', 'LC011|' || p_rotulo || ' tem de ser um número inteiro entre ' || p_minimo || ' e ' || p_maximo || '.';
  end if;
  return t::integer;
end $f$;
-- marcar ou desmarcar um aviso
create or replace function public.licitacao_marca_do_json(p jsonb, p_rotulo text) returns boolean
language plpgsql immutable set search_path to 'public', 'pg_temp' as $f$
begin
  if p is null or jsonb_typeof(p) <> 'boolean' then raise exception '%', 'LC013|Marque ou desmarque ' || p_rotulo || '.'; end if;
  return (p #>> '{}')::boolean;
end $f$;
revoke all on function public.licitacao_alertas_config_json(public.licitacao_alertas_config), public.licitacao_dias_do_json(jsonb, integer, text),
  public.licitacao_inteiro_do_json(jsonb, integer, integer, text), public.licitacao_marca_do_json(jsonb, text), public.licitacao_dias_validos(integer[], integer) from public, anon, authenticated;

-- 4) ler e ajustar -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- Quem tem a aba Licitações lê (a tela mostra "quando o sistema avisa"); `pode_ajustar` diz se esta pessoa (a de "Ver como", se for o caso) é do perfil Admin ou Gerente de Licitações.
create or replace function public.licitacao_alertas_config_ler() returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare a jsonb := public.licitacao_contrato_ator(); c public.licitacao_alertas_config%rowtype; v_pode boolean;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LC000', 'erro', 'Você não tem acesso às Licitações para ver os avisos das atas e dos contratos.'); end if;
  select * into c from public.licitacao_alertas_config;
  if c.unica is null then return jsonb_build_object('ok', false, 'codigo', 'LC003', 'erro', 'Os avisos das atas e dos contratos ainda não foram configurados no banco. Avise o suporte.'); end if;
  select u.perfil in ('Admin', 'Gerente de Licitações') into v_pode from public.auth_usuarios u where u.id = (a->>'id')::uuid;
  return jsonb_build_object('ok', true, 'pode_ajustar', coalesce(v_pode, false), 'config', public.licitacao_alertas_config_json(c));
end $f$;

-- p_dados: só o que mudou, em qualquer combinação de {vigencia_ativo, vigencia_dias, entrega_ativo, entrega_dias, dias_apos, sem_empenho_ativo, sem_empenho_dias, pagamento_ativo, pagamento_tolerancia_dias}.
-- Tudo ou nada: um valor inválido recusa a gravação inteira. `p_atualizado_em` é o carimbo que a tela leu (se outra pessoa ajustou depois, LC002 diz para reler). Devolve a configuração nova.
create or replace function public.licitacao_alertas_config_gravar(p_dados jsonb, p_atualizado_em timestamptz default null) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.licitacao_contrato_ator();
  d jsonb := coalesce(p_dados, '{}'::jsonb);
  v_pode boolean; v_antes public.licitacao_alertas_config%rowtype; v_novo public.licitacao_alertas_config%rowtype; v_autor text;
begin
  if a is null then return jsonb_build_object('ok', false, 'codigo', 'LC000', 'erro', 'Você não tem acesso às Licitações para ajustar os avisos.'); end if;
  select u.perfil in ('Admin', 'Gerente de Licitações') into v_pode from public.auth_usuarios u where u.id = (a->>'id')::uuid;
  if not coalesce(v_pode, false) then
    return jsonb_build_object('ok', false, 'codigo', 'LC001', 'erro', 'Só o Admin e o Gerente de Licitações ajustam os avisos das atas e dos contratos.');
  end if;
  v_autor := a->>'autor';
  begin
    select * into v_antes from public.licitacao_alertas_config for update;
    if v_antes.unica is null then raise exception '%', 'LC003|Os avisos das atas e dos contratos ainda não foram configurados no banco. Avise o suporte.'; end if;
    if p_atualizado_em is not null and v_antes.atualizado_em <> p_atualizado_em then
      raise exception '%', 'LC002|Outra pessoa ajustou os avisos depois que você abriu. Releia e faça de novo.';
    end if;
    v_novo := v_antes;
    if d ? 'vigencia_ativo' then v_novo.vigencia_ativo := public.licitacao_marca_do_json(d->'vigencia_ativo', 'o aviso de vigência'); end if;
    if d ? 'vigencia_dias' then v_novo.vigencia_dias := public.licitacao_dias_do_json(d->'vigencia_dias', 365, 'vigência'); end if;
    if d ? 'entrega_ativo' then v_novo.entrega_ativo := public.licitacao_marca_do_json(d->'entrega_ativo', 'o aviso de entrega'); end if;
    if d ? 'entrega_dias' then v_novo.entrega_dias := public.licitacao_dias_do_json(d->'entrega_dias', 180, 'entrega'); end if;
    if d ? 'dias_apos' then v_novo.dias_apos := public.licitacao_inteiro_do_json(d->'dias_apos', 0, 60, 'A quantidade de dias de aviso depois da data'); end if;
    if d ? 'sem_empenho_ativo' then v_novo.sem_empenho_ativo := public.licitacao_marca_do_json(d->'sem_empenho_ativo', 'o aviso de ata sem empenho'); end if;
    if d ? 'sem_empenho_dias' then v_novo.sem_empenho_dias := public.licitacao_inteiro_do_json(d->'sem_empenho_dias', 1, 365, 'A quantidade de dias do aviso de ata sem empenho'); end if;
    if d ? 'pagamento_ativo' then v_novo.pagamento_ativo := public.licitacao_marca_do_json(d->'pagamento_ativo', 'o aviso de pagamento atrasado'); end if;
    if d ? 'pagamento_tolerancia_dias' then v_novo.pagamento_tolerancia_dias := public.licitacao_inteiro_do_json(d->'pagamento_tolerancia_dias', 0, 60, 'A tolerância do aviso de pagamento atrasado (em dias)'); end if;

    if v_novo.vigencia_ativo = v_antes.vigencia_ativo and v_novo.vigencia_dias = v_antes.vigencia_dias and v_novo.entrega_ativo = v_antes.entrega_ativo and v_novo.entrega_dias = v_antes.entrega_dias
       and v_novo.dias_apos = v_antes.dias_apos and v_novo.sem_empenho_ativo = v_antes.sem_empenho_ativo and v_novo.sem_empenho_dias = v_antes.sem_empenho_dias
       and v_novo.pagamento_ativo = v_antes.pagamento_ativo and v_novo.pagamento_tolerancia_dias = v_antes.pagamento_tolerancia_dias then
      return jsonb_build_object('ok', true, 'sem_mudanca', true, 'pode_ajustar', true, 'config', public.licitacao_alertas_config_json(v_antes));
    end if;

    update public.licitacao_alertas_config set
      vigencia_ativo = v_novo.vigencia_ativo, vigencia_dias = v_novo.vigencia_dias, entrega_ativo = v_novo.entrega_ativo, entrega_dias = v_novo.entrega_dias, dias_apos = v_novo.dias_apos,
      sem_empenho_ativo = v_novo.sem_empenho_ativo, sem_empenho_dias = v_novo.sem_empenho_dias, pagamento_ativo = v_novo.pagamento_ativo, pagamento_tolerancia_dias = v_novo.pagamento_tolerancia_dias,
      anterior = public.licitacao_alertas_config_json(v_antes), atualizado_por_nome = v_autor, atualizado_em = now()
     where unica;
    select * into v_novo from public.licitacao_alertas_config;
    return jsonb_build_object('ok', true, 'pode_ajustar', true, 'config', public.licitacao_alertas_config_json(v_novo));
  exception when others then
    if position('|' in sqlerrm) <> 6 then raise; end if;
    return jsonb_build_object('ok', false, 'codigo', left(sqlerrm, 5), 'erro', substr(sqlerrm, 7), 'reler', left(sqlerrm, 5) = 'LC002');
  end;
end $f$;

revoke all on function public.licitacao_alertas_config_ler(), public.licitacao_alertas_config_gravar(jsonb, timestamptz) from public, anon;
grant execute on function public.licitacao_alertas_config_ler(), public.licitacao_alertas_config_gravar(jsonb, timestamptz) to authenticated;

-- 5) a rotina dos avisos: etapas pelos dias da configuração e os dois avisos novos ----------------------------------------------------------------------------------------------------------------
-- Vigência: um aviso por ata ou contrato EM VIGOR, na etapa em que ele está agora (a menor etapa que ainda não passou: com 60, 30 e 7 e 45 dias para o fim vale a de 60; com 30, a de 30; com 8, a de 30;
-- com 7 ou menos, e depois do fim, a de 7), de `dias_apos` dias depois do fim até o maior dos dias antes; a chave leva a etapa (`<ata>#60`), então o "Já cuidei" cala só a etapa em que foi marcado.
-- Entrega: o mesmo por empenho ativo que ainda deve item (`<ata>#<empenho>#15`). Sem empenho: um aviso por ata ou contrato em vigor que ainda não tem NENHUM empenho ativo, de `sem_empenho_dias` antes do fim até
-- `dias_apos` depois. Pagamento: UM aviso por ata ou contrato com notas ativas, sem pagamento, cujo previsto já passou há mais que a tolerância (a data da chave é a do ÚLTIMO previsto vencido: uma nota nova
-- atrasada muda a chave e avisa de novo; o aviso some sozinho quando não sobra nota atrasada). Nenhum aviso leva valor em reais. Vai ao perfil Licitações e ao responsável da ata, nunca às contas de teste.
-- O começo da função (as datas de todas as fontes e a licitação) é o da L3b.
create or replace function public.calendario_alvos(p_hoje date)
returns table(usuario_id uuid, usuario_nome text, fonte text, ref_id text, dia date, titulo text, detalhe text, aba_destino text, dias_atraso integer, texto_pronto text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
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
  ),
  c as (
    select k.*, (select max(d) from unnest(k.vigencia_dias) d) as vigencia_maximo, (select max(d) from unnest(k.entrega_dias) d) as entrega_maximo
      from public.licitacao_alertas_config k limit 1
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
  -- vigência, em etapas
  select u.id, u.nome, 'contrato_vigencia'::text, i.id::text || '#' || et.etapa, i.vigencia_fim,
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero,
         null::text, 'licitacoes'::text, (p_hoje - i.vigencia_fim),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero
         || case
              when i.vigencia_fim < p_hoje then ' venceu em ' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ' (há ' || (p_hoje - i.vigencia_fim) || case when p_hoje - i.vigencia_fim = 1 then ' dia).' else ' dias).' end
              when i.vigencia_fim = p_hoje then ' vence hoje (' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
              else ' vence em ' || (i.vigencia_fim - p_hoje) || case when i.vigencia_fim - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ').'
            end
         || ' Confira a vigência: prorrogue ou encerre.'
    from c
    join public.licitacao_instrumentos i
      on c.vigencia_ativo and i.situacao = 'em_vigor' and i.vigencia_fim between p_hoje - c.dias_apos and p_hoje + c.vigencia_maximo
    cross join lateral (select coalesce(min(d) filter (where d >= i.vigencia_fim - p_hoje), min(d)) as etapa from unnest(c.vigencia_dias) d) et
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
  union all
  -- entrega de empenho, em etapas
  select u.id, u.nome, 'contrato_entrega'::text,
         i.id::text || '#' || e.id::text || '#' || et.etapa,
         e.data_limite,
         'Entrega do empenho ' || e.numero_ne,
         null::text, 'licitacoes'::text, (p_hoje - e.data_limite),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero || ': o empenho ' || e.numero_ne
         || case
              when e.data_limite < p_hoje then ' está com a entrega atrasada (prazo ' || to_char(e.data_limite, 'DD/MM/YYYY') || ', há ' || (p_hoje - e.data_limite) || case when p_hoje - e.data_limite = 1 then ' dia).' else ' dias).' end
              when e.data_limite = p_hoje then ' tem a entrega marcada para hoje (' || to_char(e.data_limite, 'DD/MM/YYYY') || ').'
              else ' tem a entrega marcada para daqui a ' || (e.data_limite - p_hoje) || case when e.data_limite - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(e.data_limite, 'DD/MM/YYYY') || ').'
            end
         || ' Falta entregar ' || p.faltam || case when p.faltam = 1 then ' item' else ' itens' end || ': registre a entrega ou corrija a data limite.'
    from c
    join public.licitacao_empenhos e
      on c.entrega_ativo and e.situacao = 'ativo' and e.data_limite between p_hoje - c.dias_apos and p_hoje + c.entrega_maximo
    join public.licitacao_instrumentos i on i.id = e.instrumento_id
    cross join lateral (select public.licitacao_empenho_itens_a_entregar(e.id) as faltam) p
    cross join lateral (select coalesce(min(d) filter (where d >= e.data_limite - p_hoje), min(d)) as etapa from unnest(c.entrega_dias) d) et
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where p.faltam > 0
  union all
  -- ata ou contrato em vigor que vence sem nenhum empenho ativo
  select u.id, u.nome, 'contrato_sem_empenho'::text, i.id::text, i.vigencia_fim,
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero || ' sem empenho',
         null::text, 'licitacoes'::text, (p_hoje - i.vigencia_fim),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero
         || case
              when i.vigencia_fim < p_hoje then ' venceu em ' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ' (há ' || (p_hoje - i.vigencia_fim) || case when p_hoje - i.vigencia_fim = 1 then ' dia)' else ' dias)' end || ' sem nenhum empenho registrado.'
              when i.vigencia_fim = p_hoje then ' vence hoje (' || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ') e não tem nenhum empenho registrado.'
              else ' vence em ' || (i.vigencia_fim - p_hoje) || case when i.vigencia_fim - p_hoje = 1 then ' dia (' else ' dias (' end || to_char(i.vigencia_fim, 'DD/MM/YYYY') || ') e ainda não tem nenhum empenho registrado.'
            end
         || ' Registre o primeiro empenho ou, se não vai usar, encerre ' || (case i.tipo when 'ata_srp' then 'a ata.' else 'o contrato.' end)
    from c
    join public.licitacao_instrumentos i
      on c.sem_empenho_ativo and i.situacao = 'em_vigor' and i.vigencia_fim between p_hoje - c.dias_apos and p_hoje + c.sem_empenho_dias
     and not exists (select 1 from public.licitacao_empenhos e where e.instrumento_id = i.id and e.situacao = 'ativo')
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
  union all
  -- notas fiscais com o pagamento atrasado: UM aviso por ata ou contrato (sem valores em reais)
  select u.id, u.nome, 'contrato_pagamento'::text, i.id::text, a.ultimo_previsto,
         'Pagamento atrasado — ' || (case i.tipo when 'ata_srp' then 'ata ' else 'contrato ' end) || i.numero,
         null::text, 'licitacoes'::text, (p_hoje - a.ultimo_previsto),
         (case i.tipo when 'ata_srp' then 'Ata ' else 'Contrato ' end) || i.numero || ': '
         || a.qtd || case when a.qtd = 1 then ' nota fiscal está com o pagamento atrasado (' else ' notas fiscais estão com o pagamento atrasado (' end
         || array_to_string(a.lista[1:4], '; ') || case when a.qtd > 4 then '; e mais ' || (a.qtd - 4) else '' end
         || '). Confira com o órgão e registre o pagamento quando chegar.'
    from c
    join public.licitacao_instrumentos i on c.pagamento_ativo
    cross join lateral (
      select count(*) as qtd, max(n.pagamento_previsto_em) as ultimo_previsto,
             array_agg('NF ' || n.numero || ', previsto ' || to_char(n.pagamento_previsto_em, 'DD/MM') order by n.pagamento_previsto_em, n.numero) as lista
        from public.licitacao_notas n
       where n.instrumento_id = i.id and n.situacao = 'ativa' and n.pago_em is null and n.pagamento_previsto_em is not null
         and n.pagamento_previsto_em + c.pagamento_tolerancia_dias < p_hoje
    ) a
    join public.auth_usuarios u
      on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.perfil in ('Licitações', 'Gerente de Licitações') or u.id = i.responsavel_nome_pessoa_id)
   where a.qtd > 0
$f$;
-- a rotina é a única que chama (create or replace mantém isto, mas fica dito de novo)
revoke all on function public.calendario_alvos(date) from public, anon, authenticated;
