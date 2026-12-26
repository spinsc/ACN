-- Locação de rádios, fatia L1 (PLANO_LOCACAO_RADIOS.md, 26/12/2026): cadastro dos rádios pela série, contratos, saída e volta, acessórios por quantidade.
-- A cobrança (L3), a troca pelo SAC (L2) e o reajuste (L4) vêm depois. Nada se apaga: contrato e movimento errados se cancelam com motivo.
-- Só estas funções gravam. Quem vê: quem tem a aba Telecom ou Financeiro, Admin e gerentes. Quem cadastra: Telecom, Admin e gerentes.
-- Preço: só quem tem "Ver valores" (e a aba Telecom ou Financeiro, ou é Admin ou gerente). O histórico nunca leva valor em reais.

create sequence if not exists public.locacao_contrato_seq;

create table if not exists public.locacao_radios (
  id uuid primary key default gen_random_uuid(),
  serie text not null check (regexp_replace(serie, '[^A-Za-z0-9]', '', 'g') <> ''),
  serie_norm text generated always as (upper(regexp_replace(serie, '[^A-Za-z0-9]', '', 'g'))) stored,   -- só letras e números: "ZZ-001", "zz 001" e "ZZ001" são o mesmo rádio
  modelo text not null check (btrim(modelo) <> ''),
  item_id uuid references public.cadastro_itens(id) on delete set null,
  observacao text,
  ativo boolean not null default true,          -- false = fora de uso (não sai mais)
  fora_motivo text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  atualizado_em timestamptz not null default now()
);
create unique index if not exists locacao_radios_serie_uk on public.locacao_radios (serie_norm);

create table if not exists public.locacao_contratos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('LC-' || lpad(nextval('public.locacao_contrato_seq')::text, 4, '0')),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  cliente_id uuid not null references public.clientes(id),
  cliente_nome text not null,
  preco_modo text not null check (preco_modo in ('por_radio', 'fixo')),
  dia_vencimento integer not null check (dia_vencimento between 1 and 31),
  inicio date not null,
  fim_previsto date,
  cobrar_desde date not null,                   -- primeiro mês a cobrar (dia 1): evita cobrar o passado de contrato antigo
  observacao text,
  encerrado_em date,
  cancelado_em timestamptz,
  cancelado_motivo text,
  historico jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  atualizado_em timestamptz not null default now(),
  check (fim_previsto is null or fim_previsto >= inicio),
  check (extract(day from cobrar_desde) = 1 and cobrar_desde >= date_trunc('month', inicio)::date),
  check (encerrado_em is null or cancelado_em is null)
);

-- o dinheiro fica à parte: valor por rádio ao mês ou o valor fechado do mês, conforme preco_modo
create table if not exists public.locacao_contratos_valores (
  contrato_id uuid primary key references public.locacao_contratos(id) on delete cascade,
  valor numeric(12, 2) not null check (valor > 0),
  atualizado_em timestamptz not null default now(),
  atualizado_por_id uuid references public.auth_usuarios(id) on delete set null
);

-- cada preço informado ou mudado, com o motivo: o dinheiro e o motivo ficam só para quem vê valores (o histórico do contrato só diz que mudou)
create table if not exists public.locacao_precos_historico (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references public.locacao_contratos(id) on delete cascade,
  preco_modo text not null check (preco_modo in ('por_radio', 'fixo')),
  valor numeric(12, 2) not null check (valor > 0),
  motivo text,
  criado_em timestamptz not null default clock_timestamp(),   -- a hora exata: a ordem dos preços não empata
  criado_por_id uuid references public.auth_usuarios(id) on delete set null
);
create index if not exists locacao_precos_historico_contrato_idx on public.locacao_precos_historico (contrato_id);

-- uma linha por período de um rádio com um cliente (volta vazia = ainda está lá)
create table if not exists public.locacao_movimentos (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references public.locacao_contratos(id),
  radio_id uuid not null references public.locacao_radios(id),
  saida_dia date not null,
  volta_dia date,
  cancelado_em timestamptz,
  cancelado_motivo text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  check (volta_dia is null or volta_dia >= saida_dia)
);
-- um rádio só está em um contrato por vez
create unique index if not exists locacao_movimentos_fora_uk on public.locacao_movimentos (radio_id) where volta_dia is null and cancelado_em is null;
create index if not exists locacao_movimentos_contrato_idx on public.locacao_movimentos (contrato_id);
create index if not exists locacao_movimentos_radio_idx on public.locacao_movimentos (radio_id);

-- acessórios (bateria, carregador, antena): só quantidade; saída soma, volta subtrai
create table if not exists public.locacao_acessorios (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references public.locacao_contratos(id),
  descricao text not null check (btrim(descricao) <> ''),
  descricao_norm text generated always as (upper(btrim(descricao))) stored,
  tipo text not null check (tipo in ('saida', 'volta')),
  quantidade integer not null check (quantidade between 1 and 10000),
  dia date not null,
  cancelado_em timestamptz,
  cancelado_motivo text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null
);
create index if not exists locacao_acessorios_contrato_idx on public.locacao_acessorios (contrato_id);

alter table public.locacao_radios enable row level security;
alter table public.locacao_contratos enable row level security;
alter table public.locacao_contratos_valores enable row level security;
alter table public.locacao_precos_historico enable row level security;
alter table public.locacao_movimentos enable row level security;
alter table public.locacao_acessorios enable row level security;

do $pol$
declare t text;
begin
  foreach t in array array['locacao_radios', 'locacao_contratos', 'locacao_movimentos', 'locacao_acessorios'] loop
    execute format('drop policy if exists etapa17_abas on public.%I', t);
    execute format($p$create policy etapa17_abas on public.%I for select to authenticated using ((select public.tem_alguma_aba(array['telecom', 'financeiro'])) or (select public.perfil_atual()) ilike 'gerente%%')$p$, t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from authenticated', t);
  end loop;
end
$pol$;
drop policy if exists etapa17_valores on public.locacao_contratos_valores;
create policy etapa17_valores on public.locacao_contratos_valores for select to authenticated
  using ((select public.pode_ver_valores()) and ((select public.tem_alguma_aba(array['telecom', 'financeiro'])) or (select public.perfil_atual()) ilike 'gerente%'));
revoke all on public.locacao_contratos_valores from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.locacao_contratos_valores from authenticated;
drop policy if exists etapa17_valores on public.locacao_precos_historico;
create policy etapa17_valores on public.locacao_precos_historico for select to authenticated
  using ((select public.pode_ver_valores()) and ((select public.tem_alguma_aba(array['telecom', 'financeiro'])) or (select public.perfil_atual()) ilike 'gerente%'));
revoke all on public.locacao_precos_historico from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.locacao_precos_historico from authenticated;
revoke all on sequence public.locacao_contrato_seq from anon, public, authenticated;

-- quem está chamando (a pessoa vista no "Ver como" manda na permissão; o autor gravado é quem de fato entrou)
create or replace function public.locacao_ator()
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select (
    select jsonb_build_object(
      'id', coalesce((select r.id from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), u.id),
      'autor', case when auth.uid() is distinct from public.uid_efetivo()
                    then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                    else u.nome end,
      'ver', coalesce(u.perfil = 'Admin' or u.perfil ilike 'gerente%' or (select public.tem_alguma_aba(array['telecom', 'financeiro'])), false),
      'gravar', coalesce(u.perfil = 'Admin' or u.perfil ilike 'gerente%' or (select public.tem_alguma_aba(array['telecom'])), false),
      'valores', coalesce((select public.pode_ver_valores()), false))
      from public.auth_usuarios u
     where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
     limit 1
  );
$f$;
revoke all on function public.locacao_ator() from public, anon, authenticated;

create or replace function public.locacao_hoje() returns date language sql stable set search_path to 'public', 'pg_temp' as $f$
  select (now() at time zone 'America/Sao_Paulo')::date;
$f$;
revoke all on function public.locacao_hoje() from public, anon, authenticated;

create or replace function public.locacao_data(p_texto text, p_rotulo text) returns date language plpgsql immutable set search_path to 'public', 'pg_temp' as $f$
declare v date;
begin
  if nullif(btrim(coalesce(p_texto, '')), '') is null then raise exception 'Informe %.', p_rotulo using errcode = 'LR010'; end if;
  if btrim(p_texto) !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Data inválida em %.', p_rotulo using errcode = 'LR011'; end if;
  begin v := btrim(p_texto)::date; exception when others then raise exception 'Data inválida em %.', p_rotulo using errcode = 'LR011'; end;
  if v < date '2000-01-01' or v > date '2100-12-31' then raise exception 'Data fora do intervalo em %.', p_rotulo using errcode = 'LR011'; end if;
  return v;
end
$f$;
revoke all on function public.locacao_data(text, text) from public, anon, authenticated;

create or replace function public.locacao_anotar(p_contrato uuid, p_ator jsonb, p_texto text) returns void language sql security definer set search_path to 'public', 'pg_temp' as $f$
  update public.locacao_contratos
     set historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', p_ator ->> 'autor', 'texto', p_texto)), atualizado_em = now()
   where id = p_contrato;
$f$;
revoke all on function public.locacao_anotar(uuid, jsonb, text) from public, anon, authenticated;

-- a leitura da tela: rádios, contratos e, se pedido, o detalhe de um contrato
create or replace function public.locacao_ler(p_contrato uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_radios jsonb; v_contratos jsonb; v_detalhe jsonb;
begin
  if a is null or not (a ->> 'ver')::boolean then raise exception 'Sem permissão para a locação de rádios.' using errcode = 'LR001'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'serie', r.serie, 'modelo', r.modelo, 'item_id', r.item_id, 'observacao', r.observacao, 'ativo', r.ativo, 'fora_motivo', r.fora_motivo,
           'atualizado_em', r.atualizado_em, 'contrato_id', m.contrato_id, 'contrato_numero', c.numero, 'cliente_nome', c.cliente_nome, 'desde', m.saida_dia,
           'ultima_volta', (select max(x.volta_dia) from public.locacao_movimentos x where x.radio_id = r.id and x.cancelado_em is null))
         order by r.serie_norm), '[]'::jsonb)
    into v_radios
    from public.locacao_radios r
    left join public.locacao_movimentos m on m.radio_id = r.id and m.volta_dia is null and m.cancelado_em is null
    left join public.locacao_contratos c on c.id = m.contrato_id;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'numero', c.numero, 'empresa', c.empresa, 'cliente_id', c.cliente_id, 'cliente_nome', c.cliente_nome, 'preco_modo', c.preco_modo,
           'tem_preco', v.contrato_id is not null, 'valor', case when (a ->> 'valores')::boolean then v.valor end,
           'dia_vencimento', c.dia_vencimento, 'inicio', c.inicio, 'fim_previsto', c.fim_previsto, 'cobrar_desde', c.cobrar_desde, 'observacao', c.observacao,
           'encerrado_em', c.encerrado_em, 'cancelado_em', c.cancelado_em, 'cancelado_motivo', c.cancelado_motivo, 'atualizado_em', c.atualizado_em,
           'radios_fora', (select count(*) from public.locacao_movimentos m where m.contrato_id = c.id and m.volta_dia is null and m.cancelado_em is null),
           'movimentos', (select count(*) from public.locacao_movimentos m where m.contrato_id = c.id and m.cancelado_em is null),
           'acessorios_fora', (select coalesce(sum(case when x.tipo = 'saida' then x.quantidade else -x.quantidade end), 0) from public.locacao_acessorios x where x.contrato_id = c.id and x.cancelado_em is null))
         order by c.cancelado_em nulls first, c.encerrado_em nulls first, c.numero desc), '[]'::jsonb)
    into v_contratos
    from public.locacao_contratos c
    left join public.locacao_contratos_valores v on v.contrato_id = c.id;

  if p_contrato is not null then
    select jsonb_build_object(
             'historico', c.historico,
             'movimentos', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'radio_id', m.radio_id, 'serie', r.serie, 'modelo', r.modelo, 'saida_dia', m.saida_dia, 'volta_dia', m.volta_dia,
                                      'cancelado_em', m.cancelado_em, 'cancelado_motivo', m.cancelado_motivo) order by m.cancelado_em nulls first, m.volta_dia nulls first, m.saida_dia, r.serie_norm), '[]'::jsonb)
                              from public.locacao_movimentos m join public.locacao_radios r on r.id = m.radio_id where m.contrato_id = c.id),
             'acessorios', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'descricao', x.descricao, 'tipo', x.tipo, 'quantidade', x.quantidade, 'dia', x.dia,
                                      'cancelado_em', x.cancelado_em, 'cancelado_motivo', x.cancelado_motivo) order by x.dia, x.criado_em), '[]'::jsonb)
                              from public.locacao_acessorios x where x.contrato_id = c.id),
             'precos', case when (a ->> 'valores')::boolean then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'preco_modo', h.preco_modo, 'valor', h.valor, 'motivo', h.motivo, 'em', h.criado_em,
                                      'por', (select u.nome from public.auth_usuarios u where u.id = h.criado_por_id)) order by h.criado_em desc), '[]'::jsonb)
                              from public.locacao_precos_historico h where h.contrato_id = c.id) end)
      into v_detalhe
      from public.locacao_contratos c where c.id = p_contrato;
    if v_detalhe is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
  end if;

  return jsonb_build_object('hoje', public.locacao_hoje(), 'pode_gravar', (a ->> 'gravar')::boolean, 'ver_valores', (a ->> 'valores')::boolean,
                            'radios', v_radios, 'contratos', v_contratos, 'detalhe', v_detalhe);
end
$f$;
revoke all on function public.locacao_ler(uuid) from public, anon;
grant execute on function public.locacao_ler(uuid) to authenticated;

-- rádios: criar (um ou vários de uma vez), editar, tirar de uso e voltar ao uso
create or replace function public.locacao_radio_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  v_series text[]; v_norm text[]; v_dup text; v_modelo text; v_item uuid; v_obs text; v_id uuid; v_n integer;
  r public.locacao_radios;
begin
  if a is null or not (a ->> 'gravar')::boolean then raise exception 'Quem cadastra rádios é o Telecom (ou a direção).' using errcode = 'LR003'; end if;
  v_modelo := btrim(coalesce(p ->> 'modelo', '')); v_obs := nullif(btrim(coalesce(p ->> 'observacao', '')), '');
  begin v_item := nullif(p ->> 'item_id', '')::uuid; exception when others then raise exception 'Item inválido.' using errcode = 'LR020'; end;

  if v_acao = 'criar' then
    select array_agg(x order by n) into v_series from (select btrim(value) as x, ordinality as n from jsonb_array_elements_text(coalesce(p -> 'series', '[]'::jsonb)) with ordinality) s where x <> '';
    if v_series is null then raise exception 'Informe ao menos um número de série.' using errcode = 'LR021'; end if;
    if array_length(v_series, 1) > 500 then raise exception 'São no máximo 500 rádios por vez.' using errcode = 'LR022'; end if;
    if v_modelo = '' then raise exception 'Informe o modelo do rádio.' using errcode = 'LR023'; end if;
    select array_agg(upper(regexp_replace(s, '[^A-Za-z0-9]', '', 'g'))) into v_norm from unnest(v_series) s;
    if '' = any(v_norm) then raise exception 'Há um número de série sem letra nem número.' using errcode = 'LR021'; end if;
    select string_agg(distinct s, ', ') into v_dup from unnest(v_norm) s group by s having count(*) > 1 limit 1;
    if v_dup is not null then raise exception 'A série % aparece duas vezes na lista.', v_dup using errcode = 'LR024'; end if;
    select string_agg(x.serie, ', ') into v_dup from public.locacao_radios x where x.serie_norm = any(v_norm);
    if v_dup is not null then raise exception 'Já existe rádio com a série: %.', v_dup using errcode = 'LR025'; end if;
    insert into public.locacao_radios (serie, modelo, item_id, observacao, criado_por_id)
    select s, v_modelo, v_item, v_obs, (a ->> 'id')::uuid from unnest(v_series) s;
    get diagnostics v_n = row_count;
    return jsonb_build_object('ok', true, 'criados', v_n);
  end if;

  begin v_id := nullif(p ->> 'id', '')::uuid; exception when others then v_id := null; end;
  select * into r from public.locacao_radios where id = v_id for update;
  if r.id is null then raise exception 'Rádio não encontrado.' using errcode = 'LR026'; end if;

  if v_acao = 'editar' then
    if (p ->> 'atualizado_em')::timestamptz is distinct from r.atualizado_em then raise exception 'Outra pessoa mudou este rádio. Leia de novo.' using errcode = 'LR004'; end if;
    if regexp_replace(coalesce(p ->> 'serie', ''), '[^A-Za-z0-9]', '', 'g') = '' then raise exception 'Informe o número de série.' using errcode = 'LR021'; end if;
    if v_modelo = '' then raise exception 'Informe o modelo do rádio.' using errcode = 'LR023'; end if;
    select x.serie into v_dup from public.locacao_radios x where x.serie_norm = upper(regexp_replace(p ->> 'serie', '[^A-Za-z0-9]', '', 'g')) and x.id <> r.id;
    if v_dup is not null then raise exception 'Já existe rádio com a série: %.', v_dup using errcode = 'LR025'; end if;
    update public.locacao_radios set serie = btrim(p ->> 'serie'), modelo = v_modelo, item_id = v_item, observacao = v_obs, atualizado_em = now() where id = r.id;
    return jsonb_build_object('ok', true);
  elsif v_acao = 'tirar_de_uso' then
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    if exists (select 1 from public.locacao_movimentos m where m.radio_id = r.id and m.volta_dia is null and m.cancelado_em is null) then
      raise exception 'O rádio % está com um cliente. Registre a volta antes.', r.serie using errcode = 'LR027'; end if;
    update public.locacao_radios set ativo = false, fora_motivo = btrim(p ->> 'motivo'), atualizado_em = now() where id = r.id;
    return jsonb_build_object('ok', true);
  elsif v_acao = 'voltar_ao_uso' then
    update public.locacao_radios set ativo = true, fora_motivo = null, atualizado_em = now() where id = r.id;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'LR006';
end
$f$;
revoke all on function public.locacao_radio_gravar(jsonb) from public, anon;
grant execute on function public.locacao_radio_gravar(jsonb) to authenticated;

-- contratos: criar, editar, preço, encerrar, reabrir e cancelar
create or replace function public.locacao_contrato_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  c public.locacao_contratos; v_id uuid;
  v_empresa text; v_cliente uuid; v_nome text; v_modo text; v_dia integer; v_inicio date; v_fim date; v_desde date; v_obs text;
  v_valor numeric; v_tem boolean; v_primeira date; v_ultima date; v_dia_enc date; v_fora integer; v_acess integer;
begin
  if a is null or not (a ->> 'ver')::boolean then raise exception 'Sem permissão para a locação de rádios.' using errcode = 'LR001'; end if;

  -- o preço tem porta própria: quem vê valores (Telecom ou Financeiro)
  if v_acao = 'preco' then
    if not (a ->> 'valores')::boolean then raise exception 'Só quem tem "Ver valores" informa o preço.' using errcode = 'LR030'; end if;
    begin v_id := nullif(p ->> 'id', '')::uuid; exception when others then v_id := null; end;
    select * into c from public.locacao_contratos where id = v_id for update;
    if c.id is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
    if c.cancelado_em is not null or c.encerrado_em is not null then raise exception 'O contrato % está encerrado ou cancelado.', c.numero using errcode = 'LR031'; end if;
    begin v_valor := nullif(btrim(coalesce(p ->> 'valor', '')), '')::numeric; exception when others then v_valor := null; end;
    if v_valor is null or v_valor <= 0 or v_valor > 1000000 then raise exception 'Informe o valor (maior que zero).' using errcode = 'LR032'; end if;
    -- o jeito do preço muda junto com o valor: o mesmo número não troca de sentido sozinho
    v_modo := coalesce(nullif(p ->> 'preco_modo', ''), c.preco_modo);
    if v_modo not in ('por_radio', 'fixo') then raise exception 'Escolha o jeito do preço: por rádio ou valor fechado.' using errcode = 'LR035'; end if;
    select exists (select 1 from public.locacao_contratos_valores x where x.contrato_id = c.id) into v_tem;
    if v_tem and length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo para mudar o preço (5 letras ou mais).' using errcode = 'LR005'; end if;
    insert into public.locacao_contratos_valores (contrato_id, valor, atualizado_por_id) values (c.id, round(v_valor, 2), (a ->> 'id')::uuid)
      on conflict (contrato_id) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por_id = excluded.atualizado_por_id;
    insert into public.locacao_precos_historico (contrato_id, preco_modo, valor, motivo, criado_por_id)
    values (c.id, v_modo, round(v_valor, 2), case when v_tem then btrim(p ->> 'motivo') end, (a ->> 'id')::uuid);
    if v_modo <> c.preco_modo then update public.locacao_contratos set preco_modo = v_modo where id = c.id; end if;
    perform public.locacao_anotar(c.id, a, case when v_tem then 'Preço alterado' else 'Preço informado' end);
    return jsonb_build_object('ok', true);
  end if;

  if not (a ->> 'gravar')::boolean then raise exception 'Quem cadastra contratos é o Telecom (ou a direção).' using errcode = 'LR003'; end if;

  if v_acao in ('criar', 'editar') then
    v_empresa := upper(btrim(coalesce(p ->> 'empresa', '')));
    if not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then raise exception 'Escolha a empresa que aluga (ACN ou DETECH).' using errcode = 'LR033'; end if;
    begin v_cliente := nullif(p ->> 'cliente_id', '')::uuid; exception when others then v_cliente := null; end;
    select x.nome into v_nome from public.clientes x where x.id = v_cliente;
    if v_nome is null then raise exception 'Escolha o cliente no cadastro.' using errcode = 'LR034'; end if;
    v_modo := p ->> 'preco_modo';
    if v_modo is null or v_modo not in ('por_radio', 'fixo') then raise exception 'Escolha o jeito do preço: por rádio ou valor fechado.' using errcode = 'LR035'; end if;
    begin v_dia := nullif(btrim(coalesce(p ->> 'dia_vencimento', '')), '')::integer; exception when others then v_dia := null; end;
    if v_dia is null or v_dia < 1 or v_dia > 31 then raise exception 'Informe o dia do vencimento (1 a 31).' using errcode = 'LR036'; end if;
    v_inicio := public.locacao_data(p ->> 'inicio', 'o início do contrato');
    v_fim := case when nullif(btrim(coalesce(p ->> 'fim_previsto', '')), '') is null then null else public.locacao_data(p ->> 'fim_previsto', 'o fim previsto') end;
    if v_fim is not null and v_fim < v_inicio then raise exception 'O fim previsto não pode ser antes do início.' using errcode = 'LR037'; end if;
    v_desde := date_trunc('month', public.locacao_data(p ->> 'cobrar_desde', 'o primeiro mês a cobrar'))::date;
    if v_desde < date_trunc('month', v_inicio)::date then raise exception 'O primeiro mês a cobrar não pode ser antes do início do contrato.' using errcode = 'LR038'; end if;
    v_obs := nullif(btrim(coalesce(p ->> 'observacao', '')), '');
  end if;

  if v_acao = 'criar' then
    insert into public.locacao_contratos (empresa, cliente_id, cliente_nome, preco_modo, dia_vencimento, inicio, fim_previsto, cobrar_desde, observacao, criado_por_id)
    values (v_empresa, v_cliente, v_nome, v_modo, v_dia, v_inicio, v_fim, v_desde, v_obs, (a ->> 'id')::uuid)
    returning id into v_id;
    perform public.locacao_anotar(v_id, a, 'Contrato criado');
    -- o preço pode vir junto, de quem vê valores (quem não vê deixa o contrato "sem preço")
    begin v_valor := nullif(btrim(coalesce(p ->> 'valor', '')), '')::numeric; exception when others then raise exception 'Valor inválido.' using errcode = 'LR032'; end;
    if v_valor is not null then
      if not (a ->> 'valores')::boolean then raise exception 'Só quem tem "Ver valores" informa o preço.' using errcode = 'LR030'; end if;
      if v_valor <= 0 or v_valor > 1000000 then raise exception 'Informe o valor (maior que zero).' using errcode = 'LR032'; end if;
      insert into public.locacao_contratos_valores (contrato_id, valor, atualizado_por_id) values (v_id, round(v_valor, 2), (a ->> 'id')::uuid);
      insert into public.locacao_precos_historico (contrato_id, preco_modo, valor, criado_por_id) values (v_id, v_modo, round(v_valor, 2), (a ->> 'id')::uuid);
    end if;
    return jsonb_build_object('ok', true, 'id', v_id, 'numero', (select numero from public.locacao_contratos where id = v_id));
  end if;

  begin v_id := nullif(p ->> 'id', '')::uuid; exception when others then v_id := null; end;
  select * into c from public.locacao_contratos where id = v_id for update;
  if c.id is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
  if c.cancelado_em is not null then raise exception 'O contrato % foi cancelado.', c.numero using errcode = 'LR039'; end if;
  select min(m.saida_dia), max(greatest(m.saida_dia, coalesce(m.volta_dia, m.saida_dia))) into v_primeira, v_ultima from public.locacao_movimentos m where m.contrato_id = c.id and m.cancelado_em is null;
  select count(*) into v_fora from public.locacao_movimentos m where m.contrato_id = c.id and m.volta_dia is null and m.cancelado_em is null;
  select coalesce(sum(case when x.tipo = 'saida' then x.quantidade else -x.quantidade end), 0) into v_acess from public.locacao_acessorios x where x.contrato_id = c.id and x.cancelado_em is null;

  if v_acao = 'editar' then
    if (p ->> 'atualizado_em')::timestamptz is distinct from c.atualizado_em then raise exception 'Outra pessoa mudou este contrato. Leia de novo.' using errcode = 'LR004'; end if;
    if c.encerrado_em is not null then raise exception 'O contrato % está encerrado. Reabra para mudar.', c.numero using errcode = 'LR040'; end if;
    if (v_empresa <> c.empresa or v_cliente <> c.cliente_id) and v_primeira is not null then raise exception 'Empresa e cliente não mudam depois que um rádio saiu.' using errcode = 'LR041'; end if;
    if v_modo <> c.preco_modo and exists (select 1 from public.locacao_contratos_valores x where x.contrato_id = c.id) then
      raise exception 'Para mudar o jeito do preço, use "Mudar o preço".' using errcode = 'LR063'; end if;
    if v_primeira is not null and v_inicio > v_primeira then raise exception 'O início não pode ser depois do primeiro rádio que saiu (%).', to_char(v_primeira, 'DD/MM/YYYY') using errcode = 'LR042'; end if;
    update public.locacao_contratos set empresa = v_empresa, cliente_id = v_cliente, cliente_nome = v_nome, preco_modo = v_modo, dia_vencimento = v_dia,
           inicio = v_inicio, fim_previsto = v_fim, cobrar_desde = v_desde, observacao = v_obs, atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato alterado');
    return jsonb_build_object('ok', true);
  elsif v_acao = 'encerrar' then
    if c.encerrado_em is not null then raise exception 'O contrato % já está encerrado.', c.numero using errcode = 'LR040'; end if;
    v_dia_enc := public.locacao_data(p ->> 'dia', 'o dia do encerramento');
    if v_dia_enc > public.locacao_hoje() then raise exception 'O encerramento não pode ser no futuro.' using errcode = 'LR043'; end if;
    if v_dia_enc < c.inicio or v_dia_enc < coalesce(v_ultima, c.inicio) then raise exception 'O encerramento não pode ser antes do último rádio que voltou.' using errcode = 'LR044'; end if;
    if v_fora > 0 then raise exception 'Ainda há % rádio(s) com o cliente. Registre a volta antes de encerrar.', v_fora using errcode = 'LR045'; end if;
    if v_acess > 0 then raise exception 'Ainda há % acessório(s) com o cliente. Registre a volta antes de encerrar.', v_acess using errcode = 'LR046'; end if;
    update public.locacao_contratos set encerrado_em = v_dia_enc, atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato encerrado em ' || to_char(v_dia_enc, 'DD/MM/YYYY'));
    return jsonb_build_object('ok', true);
  elsif v_acao = 'reabrir' then
    if c.encerrado_em is null then raise exception 'O contrato % não está encerrado.', c.numero using errcode = 'LR047'; end if;
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    update public.locacao_contratos set encerrado_em = null, atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato reaberto: ' || btrim(p ->> 'motivo'));
    return jsonb_build_object('ok', true);
  elsif v_acao = 'cancelar' then
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    if v_primeira is not null or v_acess <> 0 then raise exception 'Contrato com rádio ou acessório registrado não se cancela: registre a volta e encerre.' using errcode = 'LR048'; end if;
    update public.locacao_contratos set cancelado_em = now(), cancelado_motivo = btrim(p ->> 'motivo'), atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato cancelado: ' || btrim(p ->> 'motivo'));
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'LR006';
end
$f$;
revoke all on function public.locacao_contrato_gravar(jsonb) from public, anon;
grant execute on function public.locacao_contrato_gravar(jsonb) to authenticated;

-- saída e volta de rádios, correção de engano e acessórios (tudo ou nada; trava o contrato e os rádios)
create or replace function public.locacao_movimento_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  c public.locacao_contratos; v_id uuid; v_ids uuid[]; v_dia date; v_n integer; v_txt text;
  m public.locacao_movimentos; x public.locacao_acessorios;
  v_tipo text; v_desc text; v_qtd integer; v_saldo integer; v_hoje date := public.locacao_hoje();
begin
  if a is null or not (a ->> 'gravar')::boolean then raise exception 'Quem registra saída e volta é o Telecom (ou a direção).' using errcode = 'LR003'; end if;

  if v_acao in ('cancelar', 'desfazer_volta') then
    begin v_id := nullif(p ->> 'movimento_id', '')::uuid; exception when others then v_id := null; end;
    select * into m from public.locacao_movimentos where id = v_id for update;
    if m.id is null or m.cancelado_em is not null then raise exception 'Movimento não encontrado ou já cancelado.' using errcode = 'LR050'; end if;
    select * into c from public.locacao_contratos where id = m.contrato_id for update;
    if c.encerrado_em is not null then raise exception 'O contrato % está encerrado. Reabra para corrigir.', c.numero using errcode = 'LR040'; end if;
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    select serie into v_txt from public.locacao_radios where id = m.radio_id;
    if v_acao = 'cancelar' then
      update public.locacao_movimentos set cancelado_em = now(), cancelado_motivo = btrim(p ->> 'motivo') where id = m.id;
      perform public.locacao_anotar(c.id, a, 'Saída do rádio ' || v_txt || ' cancelada: ' || btrim(p ->> 'motivo'));
    else
      if m.volta_dia is null then raise exception 'Este rádio ainda não tem volta.' using errcode = 'LR051'; end if;
      if exists (select 1 from public.locacao_movimentos y where y.radio_id = m.radio_id and y.id <> m.id and y.cancelado_em is null and (y.volta_dia is null or y.saida_dia >= m.volta_dia))
        then raise exception 'O rádio % já saiu de novo depois desta volta.', v_txt using errcode = 'LR052'; end if;
      update public.locacao_movimentos set volta_dia = null where id = m.id;
      perform public.locacao_anotar(c.id, a, 'Volta do rádio ' || v_txt || ' desfeita: ' || btrim(p ->> 'motivo'));
    end if;
    return jsonb_build_object('ok', true);
  end if;

  if v_acao = 'cancelar_acessorio' then
    begin v_id := nullif(p ->> 'acessorio_id', '')::uuid; exception when others then v_id := null; end;
    select * into x from public.locacao_acessorios where id = v_id for update;
    if x.id is null or x.cancelado_em is not null then raise exception 'Lançamento não encontrado ou já cancelado.' using errcode = 'LR050'; end if;
    select * into c from public.locacao_contratos where id = x.contrato_id for update;
    if c.encerrado_em is not null then raise exception 'O contrato % está encerrado. Reabra para corrigir.', c.numero using errcode = 'LR040'; end if;
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    select coalesce(sum(case when y.tipo = 'saida' then y.quantidade else -y.quantidade end), 0) into v_saldo from public.locacao_acessorios y
     where y.contrato_id = c.id and y.descricao_norm = x.descricao_norm and y.cancelado_em is null and y.id <> x.id;
    if v_saldo < 0 then raise exception 'Cancelar esta saída deixaria mais "%" voltando do que saiu. Cancele a volta primeiro.', x.descricao using errcode = 'LR053'; end if;
    update public.locacao_acessorios set cancelado_em = now(), cancelado_motivo = btrim(p ->> 'motivo') where id = x.id;
    perform public.locacao_anotar(c.id, a, 'Lançamento de acessório cancelado (' || x.descricao || '): ' || btrim(p ->> 'motivo'));
    return jsonb_build_object('ok', true);
  end if;

  begin v_id := nullif(p ->> 'contrato_id', '')::uuid; exception when others then v_id := null; end;
  select * into c from public.locacao_contratos where id = v_id for update;
  if c.id is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
  if c.cancelado_em is not null or c.encerrado_em is not null then raise exception 'O contrato % está encerrado ou cancelado.', c.numero using errcode = 'LR031'; end if;
  v_dia := public.locacao_data(p ->> 'dia', 'o dia');
  if v_dia > v_hoje then raise exception 'O dia não pode ser no futuro.' using errcode = 'LR043'; end if;
  if v_dia < c.inicio then raise exception 'O dia não pode ser antes do início do contrato (%).', to_char(c.inicio, 'DD/MM/YYYY') using errcode = 'LR054'; end if;

  if v_acao = 'acessorio' then
    v_tipo := p ->> 'tipo'; v_desc := btrim(coalesce(p ->> 'descricao', ''));
    if v_tipo is null or v_tipo not in ('saida', 'volta') then raise exception 'Diga se o acessório saiu ou voltou.' using errcode = 'LR055'; end if;
    if v_desc = '' then raise exception 'Informe o acessório.' using errcode = 'LR056'; end if;
    begin v_qtd := nullif(btrim(coalesce(p ->> 'quantidade', '')), '')::integer; exception when others then v_qtd := null; end;
    if v_qtd is null or v_qtd < 1 or v_qtd > 10000 then raise exception 'Informe a quantidade.' using errcode = 'LR057'; end if;
    if v_tipo = 'volta' then
      select coalesce(sum(case when y.tipo = 'saida' then y.quantidade else -y.quantidade end), 0) into v_saldo from public.locacao_acessorios y
       where y.contrato_id = c.id and y.descricao_norm = upper(v_desc) and y.cancelado_em is null;
      if v_qtd > v_saldo then raise exception 'Só há % "%" com o cliente.', v_saldo, v_desc using errcode = 'LR053'; end if;
    end if;
    insert into public.locacao_acessorios (contrato_id, descricao, tipo, quantidade, dia, criado_por_id) values (c.id, v_desc, v_tipo, v_qtd, v_dia, (a ->> 'id')::uuid);
    perform public.locacao_anotar(c.id, a, case v_tipo when 'saida' then 'Saíram ' else 'Voltaram ' end || v_qtd || ' ' || v_desc || ' em ' || to_char(v_dia, 'DD/MM/YYYY'));
    return jsonb_build_object('ok', true);
  end if;

  if v_acao = 'saida' then
    select array_agg(distinct value::uuid) into v_ids from jsonb_array_elements_text(coalesce(p -> 'radio_ids', '[]'::jsonb));
    if v_ids is null then raise exception 'Escolha ao menos um rádio.' using errcode = 'LR058'; end if;
    perform 1 from public.locacao_radios r where r.id = any(v_ids) order by r.id for update;
    if (select count(*) from public.locacao_radios r where r.id = any(v_ids)) <> array_length(v_ids, 1) then raise exception 'Algum rádio não foi encontrado.' using errcode = 'LR026'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r where r.id = any(v_ids) and not r.ativo;
    if v_txt is not null then raise exception 'Rádio fora de uso: %.', v_txt using errcode = 'LR059'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r join public.locacao_movimentos y on y.radio_id = r.id
     where r.id = any(v_ids) and y.volta_dia is null and y.cancelado_em is null;
    if v_txt is not null then raise exception 'Já está com um cliente: %.', v_txt using errcode = 'LR060'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r
     where r.id = any(v_ids) and exists (select 1 from public.locacao_movimentos y where y.radio_id = r.id and y.cancelado_em is null and y.volta_dia > v_dia);
    if v_txt is not null then raise exception 'Em % o rádio % ainda não tinha voltado.', to_char(v_dia, 'DD/MM/YYYY'), v_txt using errcode = 'LR061'; end if;
    insert into public.locacao_movimentos (contrato_id, radio_id, saida_dia, criado_por_id) select c.id, r, v_dia, (a ->> 'id')::uuid from unnest(v_ids) r;
    select string_agg(r.serie, ', ' order by r.serie_norm) into v_txt from public.locacao_radios r where r.id = any(v_ids);
    perform public.locacao_anotar(c.id, a, 'Saíram em ' || to_char(v_dia, 'DD/MM/YYYY') || ': ' || v_txt);
    return jsonb_build_object('ok', true, 'saidas', array_length(v_ids, 1));
  elsif v_acao = 'volta' then
    select array_agg(distinct value::uuid) into v_ids from jsonb_array_elements_text(coalesce(p -> 'movimento_ids', '[]'::jsonb));
    if v_ids is null then raise exception 'Escolha ao menos um rádio.' using errcode = 'LR058'; end if;
    perform 1 from public.locacao_movimentos y where y.id = any(v_ids) order by y.id for update;
    select count(*) into v_n from public.locacao_movimentos y where y.id = any(v_ids) and y.contrato_id = c.id and y.volta_dia is null and y.cancelado_em is null;
    if v_n <> array_length(v_ids, 1) then raise exception 'Algum rádio já voltou ou não é deste contrato. Leia de novo.' using errcode = 'LR004'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_movimentos y join public.locacao_radios r on r.id = y.radio_id where y.id = any(v_ids) and y.saida_dia > v_dia;
    if v_txt is not null then raise exception 'A volta não pode ser antes da saída: %.', v_txt using errcode = 'LR062'; end if;
    update public.locacao_movimentos set volta_dia = v_dia where id = any(v_ids);
    select string_agg(r.serie, ', ' order by r.serie_norm) into v_txt from public.locacao_movimentos y join public.locacao_radios r on r.id = y.radio_id where y.id = any(v_ids);
    perform public.locacao_anotar(c.id, a, 'Voltaram em ' || to_char(v_dia, 'DD/MM/YYYY') || ': ' || v_txt);
    return jsonb_build_object('ok', true, 'voltas', v_n);
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'LR006';
end
$f$;
revoke all on function public.locacao_movimento_gravar(jsonb) from public, anon;
grant execute on function public.locacao_movimento_gravar(jsonb) to authenticated;
