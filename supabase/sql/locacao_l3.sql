-- Locação de rádios, fatia L3 (PLANO_LOCACAO_RADIOS.md, 26/12/2026): a cobrança mensal vira conta a receber. Por cima de locacao_l1.sql e locacao_l2.sql.
-- Decisões do Matheus (26/12/2026): nasce sozinha no dia 1; o preço novo vale a partir da data informada; o mês sem preço é cobrado depois que alguém informar.
-- Regra da conta: dia da saída conta, o da volta não; valor do dia = valor do mês ÷ dias do mês; arredonda uma vez, no total do contrato.

-- o preço passa a ter a data a partir de que vale (o primeiro preço vale desde o começo do contrato)
alter table public.locacao_precos_historico add column if not exists vale_desde date;
update public.locacao_precos_historico h set vale_desde = case
    when not exists (select 1 from public.locacao_precos_historico o where o.contrato_id = h.contrato_id and o.criado_em < h.criado_em)
      then (select c.inicio from public.locacao_contratos c where c.id = h.contrato_id)
    else (h.criado_em at time zone 'America/Sao_Paulo')::date end
 where h.vale_desde is null;
alter table public.locacao_precos_historico alter column vale_desde set not null;

create table public.locacao_cobrancas (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references public.locacao_contratos(id),
  competencia date not null check (extract(day from competencia) = 1),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  receber_id uuid not null references public.financeiro_receber(id),
  valor numeric(14, 2) not null check (valor > 0),
  detalhe jsonb not null,
  valor_de_hoje numeric(14, 2),        -- o que o registro daria agora; diferente do cobrado = "conferir"
  conferido_valor numeric(14, 2),      -- o valor de hoje que o Financeiro já olhou e deixou como está
  criado_em timestamptz not null default now(),
  revisto_em timestamptz,
  unique (contrato_id, competencia)
);
create index locacao_cobrancas_receber_idx on public.locacao_cobrancas (receber_id);
alter table public.locacao_cobrancas enable row level security;
create policy etapa17_valores on public.locacao_cobrancas for select to authenticated
  using ((select public.pode_ver_valores()) and ((select public.tem_alguma_aba(array['telecom', 'financeiro'])) or (select public.perfil_atual()) ilike 'gerente%'));
revoke all on public.locacao_cobrancas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.locacao_cobrancas from authenticated;

alter table public.financeiro_receber drop constraint financeiro_receber_origem_check;
alter table public.financeiro_receber add constraint financeiro_receber_origem_check check (origem in ('nota_parcela', 'nota_sem_parcela', 'manual', 'locacao'));

create or replace function public.locacao_vencimento(p_mes date, p_dia integer)
returns date language sql immutable set search_path to 'public', 'pg_temp' as $f$
  select make_date(extract(year from p_mes)::int, extract(month from p_mes)::int,
                   least(p_dia, extract(day from (date_trunc('month', p_mes) + interval '1 month - 1 day'))::int));
$f$;
revoke all on function public.locacao_vencimento(date, integer) from public, anon, authenticated;

-- quanto o contrato cobra num mês, com o detalhe. motivo: 'nada' (nenhum dia cobrável) ou 'sem_preco'
create or replace function public.locacao_calcular(p_contrato uuid, p_mes date)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  c public.locacao_contratos;
  v_ini date := date_trunc('month', p_mes)::date;
  v_fim date := (date_trunc('month', p_mes) + interval '1 month - 1 day')::date;
  v jsonb;
begin
  select * into c from public.locacao_contratos where id = p_contrato;
  if c.id is null or c.cancelado_em is not null then return jsonb_build_object('valor', 0, 'motivo', 'nada'); end if;
  with dias as (
    -- o dia do encerramento não conta (como o dia da volta)
    select d::date as dia from generate_series(greatest(v_ini, c.inicio)::timestamp, least(v_fim, coalesce(c.encerrado_em - 1, v_fim))::timestamp, interval '1 day') d
  ), preco as (
    select x.dia, p.valor, coalesce(p.preco_modo, c.preco_modo) as modo
      from dias x left join lateral (
        -- o preço em vigor no dia; antes do primeiro, vale o primeiro
        select h.valor, h.preco_modo from public.locacao_precos_historico h where h.contrato_id = c.id
         order by (h.vale_desde <= x.dia) desc, case when h.vale_desde <= x.dia then h.vale_desde end desc nulls last, h.vale_desde, h.criado_em desc
         limit 1) p on true
  ), ocup as (
    select x.dia, m.radio_id from dias x join public.locacao_movimentos m
      on m.contrato_id = c.id and m.cancelado_em is null and m.saida_dia <= x.dia and (m.volta_dia is null or x.dia < m.volta_dia)
  ), por_dia as (
    select o.dia, count(*) as n from ocup o group by o.dia
  ), conta as (
    select p.dia, p.valor, p.modo,
           case when p.modo = 'fixo' then
                  -- valor fechado: o período do contrato; depois do fim previsto, só enquanto houver rádio com o cliente
                  case when c.fim_previsto is null or p.dia <= c.fim_previsto or q.n is not null then 1 else 0 end
                else coalesce(q.n, 0) end as unidades
      from preco p left join por_dia q on q.dia = p.dia
  )
  select jsonb_build_object(
           'valor', coalesce(round(sum(k.valor * k.unidades) / extract(day from v_fim)::numeric, 2), 0),
           'motivo', case when coalesce(sum(k.unidades), 0) = 0 then 'nada' when bool_or(k.unidades > 0 and k.valor is null) then 'sem_preco' end,
           'dias_no_mes', extract(day from v_fim)::int,
           'radios', (select coalesce(jsonb_agg(jsonb_build_object('serie', r.serie, 'modelo', r.modelo, 'dias', n.dias, 'de', n.de, 'ate', n.ate) order by r.serie_norm), '[]'::jsonb)
                        from (select o.radio_id, count(*) as dias, min(o.dia) as de, max(o.dia) as ate from ocup o group by o.radio_id) n
                        join public.locacao_radios r on r.id = n.radio_id),
           'precos', (select coalesce(jsonb_agg(jsonb_build_object('valor', q.valor, 'modo', q.modo, 'de', q.de, 'ate', q.ate, 'unidades', q.un) order by q.de), '[]'::jsonb)
                        from (select k2.valor, k2.modo, min(k2.dia) as de, max(k2.dia) as ate, sum(k2.unidades) as un from conta k2
                               where k2.unidades > 0 and k2.valor is not null group by k2.valor, k2.modo) q))
    into v from conta k;
  return v;
end
$f$;
revoke all on function public.locacao_calcular(uuid, date) from public, anon, authenticated;

-- a rotina do dia 1: cobra cada mês passado que ainda não foi cobrado (a partir do "cobrar a partir de" do contrato)
create or replace function public.locacao_cobrar(p_hoje date default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  v_hoje date := coalesce(p_hoje, public.locacao_hoje());
  v_atual date := date_trunc('month', coalesce(p_hoje, public.locacao_hoje()))::date;
  c public.locacao_contratos; m date; v jsonb; v_valor numeric; v_venc date; v_rec uuid; v_num text; v_doc text;
  v_n integer := 0; v_erros jsonb := '[]'::jsonb; v_agora timestamptz := now();
begin
  perform pg_advisory_xact_lock(hashtext('locacao_cobrar'));
  for c in select * from public.locacao_contratos where cancelado_em is null order by numero loop
    m := c.cobrar_desde;
    while m < v_atual loop
      if not exists (select 1 from public.locacao_cobrancas k where k.contrato_id = c.id and k.competencia = m) then
        begin
          v := public.locacao_calcular(c.id, m);
          v_valor := (v ->> 'valor')::numeric;
          if v ->> 'motivo' is null and v_valor > 0 then
            -- o dia do contrato no mês em que a conta nasce; se já passou, o do mês seguinte
            v_venc := public.locacao_vencimento(v_atual, c.dia_vencimento);
            if v_venc < v_hoje then v_venc := public.locacao_vencimento((v_atual + interval '1 month')::date, c.dia_vencimento); end if;
            select regexp_replace(coalesce(x.documento, ''), '[^0-9]', '', 'g') into v_doc from public.clientes x where x.id = c.cliente_id;
            if v_doc is not null and length(v_doc) not in (11, 14) then v_doc := null; end if;
            -- ajustado_em: o vencimento é o do contrato, o prazo do cliente não mexe nele
            insert into public.financeiro_receber (empresa, origem, cliente_id, cliente_nome, cliente_doc, entre_empresas, emissao_dia, descricao, vencimento, valor, ajustado_em, historico)
            values (c.empresa, 'locacao', c.cliente_id, c.cliente_nome, v_doc, public.empresa_do_cnpj(v_doc) is not null, v_hoje,
                    'Locação de rádios ' || c.numero || ' · ' || to_char(m, 'MM/YYYY'), v_venc, v_valor, v_agora,
                    jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'locacao', 'texto', 'Cobrança da locação ' || c.numero || ', competência ' || to_char(m, 'MM/YYYY') || '.')))
            returning id, numero into v_rec, v_num;
            insert into public.locacao_cobrancas (contrato_id, competencia, empresa, receber_id, valor, detalhe, valor_de_hoje)
            values (c.id, m, c.empresa, v_rec, v_valor, v, v_valor);
            perform public.locacao_anotar(c.id, jsonb_build_object('autor', 'Sistema'), 'Cobrança de ' || to_char(m, 'MM/YYYY') || ' gerada: ' || v_num);
            v_n := v_n + 1;
          end if;
        exception when others then
          raise warning 'locacao_cobrar: contrato % mes %: %', c.numero, m, sqlerrm;
          v_erros := v_erros || jsonb_build_object('contrato', c.numero, 'mes', m, 'erro', sqlerrm);
        end;
      end if;
      m := (m + interval '1 month')::date;
    end loop;
  end loop;
  return jsonb_build_object('geradas', v_n, 'erros', v_erros);
end
$f$;
revoke all on function public.locacao_cobrar(date) from public, anon, authenticated;

-- o registro mudou depois da cobrança: a conta não muda sozinha, fica "conferir".
-- Uma vez por gravação (e não por rádio): uma saída de cem rádios recalcula cada mês cobrado uma vez só.
create or replace function public.locacao_rever_cobrancas()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
begin
  update public.locacao_cobrancas k
     set valor_de_hoje = (public.locacao_calcular(k.contrato_id, k.competencia) ->> 'valor')::numeric, revisto_em = now()
   where k.contrato_id in (select n.contrato_id from novos n);
  return null;
end
$f$;
revoke all on function public.locacao_rever_cobrancas() from public, anon, authenticated;
create or replace function public.locacao_rever_contrato()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
begin
  update public.locacao_cobrancas k
     set valor_de_hoje = (public.locacao_calcular(k.contrato_id, k.competencia) ->> 'valor')::numeric, revisto_em = now()
   where k.contrato_id = new.id;
  return null;
end
$f$;
revoke all on function public.locacao_rever_contrato() from public, anon, authenticated;
create trigger locacao_rever_ao_incluir after insert on public.locacao_movimentos referencing new table as novos for each statement execute function public.locacao_rever_cobrancas();
create trigger locacao_rever_ao_mudar after update on public.locacao_movimentos referencing new table as novos for each statement execute function public.locacao_rever_cobrancas();
create trigger locacao_rever_preco after insert on public.locacao_precos_historico referencing new table as novos for each statement execute function public.locacao_rever_cobrancas();
create trigger locacao_rever_contrato after update of inicio, fim_previsto, encerrado_em, cancelado_em, preco_modo on public.locacao_contratos for each row execute function public.locacao_rever_contrato();

-- o que o Financeiro vê nas Contas a receber: o detalhe de cada cobrança e o que ficou sem cobrar
create or replace function public.locacao_financeiro_ler()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_atual date := date_trunc('month', public.locacao_hoje())::date;
  v_cobrancas jsonb; v_pendencias jsonb := '[]'::jsonb; c public.locacao_contratos; m date; v jsonb; v_meses text[]; v_gerar text[];
begin
  if a is null or not (a ->> 'valores')::boolean or not (select public.tem_alguma_aba(array['financeiro'])) then
    raise exception 'Sem permissão para as cobranças da locação.' using errcode = 'LR001'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'receber_id', k.receber_id, 'contrato_id', k.contrato_id, 'contrato', ct.numero, 'competencia', k.competencia,
           'valor', k.valor, 'valor_de_hoje', k.valor_de_hoje,
           'conferir', r.situacao <> 'cancelado' and k.valor_de_hoje is distinct from k.valor and k.valor_de_hoje is distinct from r.valor and k.valor_de_hoje is distinct from k.conferido_valor,
           'detalhe', k.detalhe) order by k.competencia desc, ct.numero), '[]'::jsonb)
    into v_cobrancas
    from public.locacao_cobrancas k join public.locacao_contratos ct on ct.id = k.contrato_id join public.financeiro_receber r on r.id = k.receber_id;
  for c in select * from public.locacao_contratos where cancelado_em is null order by numero loop
    m := c.cobrar_desde; v_meses := '{}'; v_gerar := '{}';
    while m < v_atual loop
      if not exists (select 1 from public.locacao_cobrancas k where k.contrato_id = c.id and k.competencia = m) then
        v := public.locacao_calcular(c.id, m);
        if v ->> 'motivo' = 'sem_preco' then v_meses := v_meses || to_char(m, 'MM/YYYY');
        elsif v ->> 'motivo' is null and (v ->> 'valor')::numeric > 0 then v_gerar := v_gerar || to_char(m, 'MM/YYYY'); end if;
      end if;
      m := (m + interval '1 month')::date;
    end loop;
    if array_length(v_meses, 1) > 0 or array_length(v_gerar, 1) > 0 then
      v_pendencias := v_pendencias || jsonb_build_object('contrato_id', c.id, 'contrato', c.numero, 'cliente_nome', c.cliente_nome, 'empresa', c.empresa,
                        'preco_modo', c.preco_modo, 'inicio', c.inicio, 'sem_preco', to_jsonb(v_meses), 'a_gerar', to_jsonb(v_gerar));
    end if;
  end loop;
  return jsonb_build_object('cobrancas', v_cobrancas, 'pendencias', v_pendencias);
end
$f$;
revoke all on function public.locacao_financeiro_ler() from public, anon;
grant execute on function public.locacao_financeiro_ler() to authenticated;

-- o Financeiro olhou a diferença e deixa a conta como está
create or replace function public.locacao_cobranca_conferir(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  k public.locacao_cobrancas; v_id uuid;
begin
  if a is null or not (a ->> 'valores')::boolean or not (select public.tem_alguma_aba(array['financeiro'])) then
    raise exception 'Sem permissão para as cobranças da locação.' using errcode = 'LR001'; end if;
  begin v_id := nullif(p ->> 'cobranca_id', '')::uuid; exception when others then v_id := null; end;
  select * into k from public.locacao_cobrancas where id = v_id for update;
  if k.id is null then raise exception 'Cobrança não encontrada.' using errcode = 'LR002'; end if;
  if (p ->> 'valor_de_hoje')::numeric is distinct from k.valor_de_hoje then raise exception 'O registro mudou de novo. Leia de novo.' using errcode = 'LR004'; end if;
  update public.locacao_cobrancas set conferido_valor = valor_de_hoje where id = k.id;
  update public.financeiro_receber set atualizado_em = now(), historico = historico || jsonb_build_array(jsonb_build_object('em', now(), 'por', a ->> 'autor', 'acao', 'locacao',
           'texto', 'Conferido: o registro da locação mudou e a conta fica como está.'))
   where id = k.receber_id;
  return jsonb_build_object('ok', true);
end
$f$;
revoke all on function public.locacao_cobranca_conferir(jsonb) from public, anon;
grant execute on function public.locacao_cobranca_conferir(jsonb) to authenticated;

-- o contrato: o preço com a data a partir de que vale
create or replace function public.locacao_contrato_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  c public.locacao_contratos; v_id uuid;
  v_empresa text; v_cliente uuid; v_nome text; v_modo text; v_dia integer; v_inicio date; v_fim date; v_desde date; v_obs text;
  v_valor numeric; v_tem boolean; v_primeira date; v_ultima date; v_dia_enc date; v_fora integer; v_acess integer; v_vale date; v_modo_hoje text;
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
    -- o primeiro preço vale desde o começo do contrato; a mudança, desde a data informada
    v_vale := case when v_tem then public.locacao_data(p ->> 'vale_desde', 'a partir de quando vale') else c.inicio end;
    if v_vale < c.inicio then raise exception 'O preço não pode valer antes do início do contrato (%).', to_char(c.inicio, 'DD/MM/YYYY') using errcode = 'LR064'; end if;
    if v_vale > public.locacao_hoje() + 366 then raise exception 'A data é longe demais (no máximo um ano à frente).' using errcode = 'LR064'; end if;
    insert into public.locacao_contratos_valores (contrato_id, valor, atualizado_por_id) values (c.id, round(v_valor, 2), (a ->> 'id')::uuid)
      on conflict (contrato_id) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por_id = excluded.atualizado_por_id;
    insert into public.locacao_precos_historico (contrato_id, preco_modo, valor, motivo, criado_por_id, vale_desde)
    values (c.id, v_modo, round(v_valor, 2), case when v_tem then btrim(p ->> 'motivo') end, (a ->> 'id')::uuid, v_vale);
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
      insert into public.locacao_precos_historico (contrato_id, preco_modo, valor, criado_por_id, vale_desde) values (v_id, v_modo, round(v_valor, 2), (a ->> 'id')::uuid, v_inicio);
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
    -- com preço, o jeito só muda pelo "Mudar o preço" (a tela manda o que está em vigor hoje, que pode diferir de um preço já marcado para depois)
    if exists (select 1 from public.locacao_contratos_valores x where x.contrato_id = c.id) then
      select h.preco_modo into v_modo_hoje from public.locacao_precos_historico h where h.contrato_id = c.id
       order by (h.vale_desde <= public.locacao_hoje()) desc, case when h.vale_desde <= public.locacao_hoje() then h.vale_desde end desc nulls last, h.vale_desde, h.criado_em desc limit 1;
      if v_modo <> c.preco_modo and v_modo is distinct from v_modo_hoje then raise exception 'Para mudar o jeito do preço, use "Mudar o preço".' using errcode = 'LR063'; end if;
      v_modo := c.preco_modo;
    end if;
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

-- a leitura: preço em vigor hoje, o próximo e as cobranças do contrato
create or replace function public.locacao_ler(p_contrato uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_radios jsonb; v_contratos jsonb; v_detalhe jsonb;
begin
  if a is null or not (a ->> 'ver')::boolean then raise exception 'Sem permissão para a locação de rádios.' using errcode = 'LR001'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'serie', r.serie, 'modelo', r.modelo, 'item_id', r.item_id, 'observacao', r.observacao, 'ativo', r.ativo, 'fora_motivo', r.fora_motivo,
           'perdido_em', r.perdido_em, 'perdido_motivo', r.perdido_motivo,
           'atualizado_em', r.atualizado_em, 'contrato_id', m.contrato_id, 'contrato_numero', c.numero, 'cliente_nome', c.cliente_nome, 'desde', m.saida_dia,
           'conserto', (select jsonb_build_object('id', k.id, 'os_numero', k.os_numero, 'os_status', o.status, 'desde', k.entrada_dia, 'defeito', k.defeito)
                          from public.locacao_consertos k left join public.sac_ordens_servico o on o.id = k.os_id
                         where k.radio_id = r.id and k.volta_dia is null and k.cancelado_em is null),
           -- quem voltou do cliente ou do conserto num dia só sai de novo a partir dele
           'ultima_volta', greatest((select max(x.volta_dia) from public.locacao_movimentos x where x.radio_id = r.id and x.cancelado_em is null),
                                    (select max(k.volta_dia) from public.locacao_consertos k where k.radio_id = r.id and k.cancelado_em is null)))
         order by r.serie_norm), '[]'::jsonb)
    into v_radios
    from public.locacao_radios r
    left join public.locacao_movimentos m on m.radio_id = r.id and m.volta_dia is null and m.cancelado_em is null
    left join public.locacao_contratos c on c.id = m.contrato_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'numero', c.numero, 'empresa', c.empresa, 'cliente_id', c.cliente_id, 'cliente_nome', c.cliente_nome, 'preco_modo', coalesce(h.preco_modo, c.preco_modo),
           'tem_preco', v.contrato_id is not null, 'valor', case when (a ->> 'valores')::boolean then coalesce(h.valor, v.valor) end,
           'proximo_preco', case when (a ->> 'valores')::boolean then
               (select jsonb_build_object('valor', f.valor, 'preco_modo', f.preco_modo, 'vale_desde', f.vale_desde) from public.locacao_precos_historico f
                 where f.contrato_id = c.id and f.vale_desde > public.locacao_hoje() order by f.vale_desde, f.criado_em desc limit 1) end,
           'dia_vencimento', c.dia_vencimento, 'inicio', c.inicio, 'fim_previsto', c.fim_previsto, 'cobrar_desde', c.cobrar_desde, 'observacao', c.observacao,
           'encerrado_em', c.encerrado_em, 'cancelado_em', c.cancelado_em, 'cancelado_motivo', c.cancelado_motivo, 'atualizado_em', c.atualizado_em,
           'radios_fora', (select count(*) from public.locacao_movimentos m where m.contrato_id = c.id and m.volta_dia is null and m.cancelado_em is null),
           'movimentos', (select count(*) from public.locacao_movimentos m where m.contrato_id = c.id and m.cancelado_em is null),
           'acessorios_fora', (select coalesce(sum(case when x.tipo = 'saida' then x.quantidade else -x.quantidade end), 0) from public.locacao_acessorios x where x.contrato_id = c.id and x.cancelado_em is null))
         order by c.cancelado_em nulls first, c.encerrado_em nulls first, c.numero desc), '[]'::jsonb)
    into v_contratos
    from public.locacao_contratos c
    left join public.locacao_contratos_valores v on v.contrato_id = c.id
    left join lateral (
      select x.valor, x.preco_modo from public.locacao_precos_historico x where x.contrato_id = c.id
       order by (x.vale_desde <= public.locacao_hoje()) desc, case when x.vale_desde <= public.locacao_hoje() then x.vale_desde end desc nulls last, x.vale_desde, x.criado_em desc
       limit 1) h on true;
  if p_contrato is not null then
    select jsonb_build_object(
             'historico', c.historico,
             'movimentos', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'radio_id', m.radio_id, 'serie', r.serie, 'modelo', r.modelo, 'saida_dia', m.saida_dia, 'volta_dia', m.volta_dia,
                                      'cancelado_em', m.cancelado_em, 'cancelado_motivo', m.cancelado_motivo, 'perdido', m.perdido,
                                      'os_numero', (select k.os_numero from public.locacao_consertos k where k.movimento_id = m.id and k.cancelado_em is null order by k.criado_em desc limit 1))
                                      order by m.cancelado_em nulls first, m.volta_dia nulls first, m.saida_dia, r.serie_norm), '[]'::jsonb)
                              from public.locacao_movimentos m join public.locacao_radios r on r.id = m.radio_id where m.contrato_id = c.id),
             'acessorios', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'descricao', x.descricao, 'tipo', x.tipo, 'quantidade', x.quantidade, 'dia', x.dia,
                                      'cancelado_em', x.cancelado_em, 'cancelado_motivo', x.cancelado_motivo) order by x.dia, x.criado_em), '[]'::jsonb)
                              from public.locacao_acessorios x where x.contrato_id = c.id),
             'precos', case when (a ->> 'valores')::boolean then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'preco_modo', h.preco_modo, 'valor', h.valor, 'motivo', h.motivo, 'em', h.criado_em, 'vale_desde', h.vale_desde,
                                      'por', (select u.nome from public.auth_usuarios u where u.id = h.criado_por_id)) order by h.vale_desde desc, h.criado_em desc), '[]'::jsonb)
                              from public.locacao_precos_historico h where h.contrato_id = c.id) end,
             'cobrancas', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'competencia', k.competencia, 'numero', r.numero, 'situacao', r.situacao,
                                      'valor', case when (a ->> 'valores')::boolean then r.valor end,
                                      'conferir', r.situacao <> 'cancelado' and k.valor_de_hoje is distinct from k.valor and k.valor_de_hoje is distinct from r.valor and k.valor_de_hoje is distinct from k.conferido_valor)
                                      order by k.competencia desc), '[]'::jsonb)
                              from public.locacao_cobrancas k join public.financeiro_receber r on r.id = k.receber_id where k.contrato_id = c.id))
      into v_detalhe
      from public.locacao_contratos c where c.id = p_contrato;
    if v_detalhe is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
  end if;
  return jsonb_build_object('hoje', public.locacao_hoje(), 'pode_gravar', (a ->> 'gravar')::boolean, 'ver_valores', (a ->> 'valores')::boolean,
                            'radios', v_radios, 'contratos', v_contratos, 'detalhe', v_detalhe);
end
$f$;

-- a rotina: dia 1, 6h de Brasília (para desligar: select cron.unschedule('locacao-cobrar'))
select cron.schedule('locacao-cobrar', '0 9 1 * *', 'select public.locacao_cobrar()');
