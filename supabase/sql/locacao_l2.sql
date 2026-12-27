-- Locação de rádios, fatia L2 (PLANO_LOCACAO_RADIOS.md, 26/12/2026): troca pelo SAC, conserto, perda e histórico de cada rádio. Por cima de locacao_l1.sql.
-- Decisões do Matheus (26/12/2026): a OS da troca nasce sozinha (o Telecom não tem a aba SAC); o rádio consertado volta a ficar disponível quando o
-- Telecom confirma; o rádio com defeito também vai ao conserto na devolução normal e da prateleira.
-- A OS é do Laboratório, tipo "Conserto", sem cobrança, com a demanda de execução; "Voltou do conserto" encerra a OS concluída como entregue à própria empresa.

alter table public.locacao_radios add column if not exists perdido_em date;
alter table public.locacao_radios add column if not exists perdido_motivo text;
-- o que não vem dos movimentos nem dos consertos (perdido na prateleira, achado, fora de uso, voltou ao uso)
alter table public.locacao_radios add column if not exists eventos jsonb not null default '[]'::jsonb;
alter table public.locacao_movimentos add column if not exists perdido boolean not null default false;

create table public.locacao_consertos (
  id uuid primary key default gen_random_uuid(),
  radio_id uuid not null references public.locacao_radios(id),
  contrato_id uuid references public.locacao_contratos(id),
  movimento_id uuid references public.locacao_movimentos(id),
  os_id uuid references public.sac_ordens_servico(id) on delete set null,
  os_numero text not null,
  defeito text not null check (btrim(defeito) <> ''),
  entrada_dia date not null,
  volta_dia date,
  cancelado_em timestamptz,
  cancelado_motivo text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  check (volta_dia is null or volta_dia >= entrada_dia)
);
create unique index locacao_consertos_aberto_uk on public.locacao_consertos (radio_id) where volta_dia is null and cancelado_em is null;
create index locacao_consertos_radio_idx on public.locacao_consertos (radio_id);
create index locacao_consertos_movimento_idx on public.locacao_consertos (movimento_id);
create index locacao_consertos_contrato_idx on public.locacao_consertos (contrato_id);
alter table public.locacao_consertos enable row level security;
create policy etapa17_abas on public.locacao_consertos for select to authenticated
  using ((select public.tem_alguma_aba(array['telecom', 'financeiro'])) or (select public.perfil_atual()) ilike 'gerente%');
revoke all on public.locacao_consertos from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.locacao_consertos from authenticated;

-- abre a OS do Laboratório (sem cobrança), a demanda de execução e o registro do conserto, tudo na mesma gravação
create or replace function public.locacao_abrir_conserto(p_ator jsonb, p_radio uuid, p_contrato uuid, p_movimento uuid, p_empresa text, p_defeito text, p_dia date)
returns text language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  r public.locacao_radios; c public.locacao_contratos;
  v_def text := btrim(coalesce(p_defeito, '')); v_num text; v_os uuid; v_email text; v_obs text; v_cliente text; v_agora timestamptz := now();
begin
  select * into r from public.locacao_radios where id = p_radio;
  if r.id is null then raise exception 'Rádio não encontrado.' using errcode = 'LR026'; end if;
  if length(v_def) < 3 then raise exception 'Escreva o defeito do rádio % (3 letras ou mais).', r.serie using errcode = 'LR070'; end if;
  if p_empresa is null or not exists (select 1 from public.fiscal_emitentes e where e.codigo = p_empresa) then
    raise exception 'Escolha a empresa da OS (ACN ou DETECH).' using errcode = 'LR033'; end if;
  if exists (select 1 from public.locacao_consertos k where k.radio_id = r.id and k.volta_dia is null and k.cancelado_em is null) then
    raise exception 'O rádio % já está no conserto.', r.serie using errcode = 'LR071'; end if;
  if p_contrato is not null then select * into c from public.locacao_contratos where id = p_contrato; end if;
  v_cliente := coalesce(c.cliente_nome, 'Locação de rádios (aparelho na prateleira)');
  v_obs := 'Rádio de locação' || case when c.id is not null then ' do contrato ' || c.numero || ' (' || c.cliente_nome || ')' else '' end
           || '. Aparelho da empresa: depois do conserto, o Telecom confirma a volta na aba Locação (não é entrega ao cliente).';
  select u.email into v_email from public.auth_usuarios u where u.id = (p_ator ->> 'id')::uuid;
  for i in 1..5 loop
    v_num := public.proximo_numero_os();
    begin
      insert into public.sac_ordens_servico (numero_os, empresa, tipo_servico, tipo_projeto, equipamento_nome, modelo, numero_serie, quantidade, defeito_reclamado,
             equipamentos_lista, arquivos_os, observacoes, cliente_nome, status, cobranca, aprovado, is_manutencao_veicular, data_abertura, criado_por_nome, criado_por_email, atualizado_em)
      values (v_num, p_empresa, 'Conserto', 'Manutencao Corretiva', 'Rádio ' || r.modelo, r.modelo, r.serie, 1, v_def,
             jsonb_build_array(jsonb_build_object('marca', '', 'modelo', r.modelo, 'numero_serie', r.serie, 'chassi', '', 'defeito', v_def, 'veiculo_id', '')),
             '[]'::jsonb, v_obs, v_cliente, 'Aprovado', 'garantia', true, false, v_agora, p_ator ->> 'autor', v_email, v_agora)
      returning id into v_os;
      exit;
    exception when unique_violation then
      if i = 5 then raise; end if;
    end;
  end loop;
  insert into public.demandas_setoriais (setor_destino, descricao, numero_opl, status, criado_por, criado_por_nome, data_abertura, sac_os_id, sac_fase, logs_demanda)
  values ('Laboratorio', '[SAC-EXEC] ' || v_num || ' — Rádio ' || r.modelo || ' ' || r.serie || ' | ' || v_def, v_num, 'Pendente', v_email, p_ator ->> 'autor', v_agora, v_os, 'execucao',
          jsonb_build_array(jsonb_build_object('texto', 'Rádio de locação (sem cobrança): encaminhado para conserto.', 'usuario', p_ator ->> 'autor', 'hora', v_agora)));
  insert into public.locacao_consertos (radio_id, contrato_id, movimento_id, os_id, os_numero, defeito, entrada_dia, criado_por_id)
  values (r.id, p_contrato, p_movimento, v_os, v_num, v_def, p_dia, (p_ator ->> 'id')::uuid);
  return v_num;
end
$f$;
revoke all on function public.locacao_abrir_conserto(jsonb, uuid, uuid, uuid, text, text, date) from public, anon, authenticated;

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
                                      'cancelado_em', m.cancelado_em, 'cancelado_motivo', m.cancelado_motivo, 'perdido', m.perdido,
                                      'os_numero', (select k.os_numero from public.locacao_consertos k where k.movimento_id = m.id and k.cancelado_em is null order by k.criado_em desc limit 1))
                                      order by m.cancelado_em nulls first, m.volta_dia nulls first, m.saida_dia, r.serie_norm), '[]'::jsonb)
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

create or replace function public.locacao_radio_historico(p_radio uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  r public.locacao_radios; v jsonb;
begin
  if a is null or not (a ->> 'ver')::boolean then raise exception 'Sem permissão para a locação de rádios.' using errcode = 'LR001'; end if;
  select * into r from public.locacao_radios where id = p_radio;
  if r.id is null then raise exception 'Rádio não encontrado.' using errcode = 'LR026'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('dia', h.dia, 'texto', h.texto, 'por', h.por) order by h.dia desc, h.base desc, h.ordem desc), '[]'::jsonb) into v from (
    select (r.criado_em at time zone 'America/Sao_Paulo')::date as dia, r.criado_em as base, 0 as ordem, 'Cadastrado' as texto, (select u.nome from public.auth_usuarios u where u.id = r.criado_por_id) as por
    union all
    select m.saida_dia, m.criado_em, 1, 'Saiu para ' || c.cliente_nome || ' (' || c.numero || ')', (select u.nome from public.auth_usuarios u where u.id = m.criado_por_id)
      from public.locacao_movimentos m join public.locacao_contratos c on c.id = m.contrato_id where m.radio_id = r.id and m.cancelado_em is null
    union all
    select m.volta_dia, m.criado_em, 2, case when m.perdido then 'Dado como perdido com ' else 'Voltou de ' end || c.cliente_nome || ' (' || c.numero || ')', null
      from public.locacao_movimentos m join public.locacao_contratos c on c.id = m.contrato_id where m.radio_id = r.id and m.cancelado_em is null and m.volta_dia is not null
    union all
    select (m.cancelado_em at time zone 'America/Sao_Paulo')::date, m.cancelado_em, 3, 'Saída para ' || c.cliente_nome || ' cancelada: ' || coalesce(m.cancelado_motivo, ''), null
      from public.locacao_movimentos m join public.locacao_contratos c on c.id = m.contrato_id where m.radio_id = r.id and m.cancelado_em is not null
    union all
    select k.entrada_dia, k.criado_em, 4, 'Foi para o conserto (' || k.os_numero || '): ' || k.defeito, (select u.nome from public.auth_usuarios u where u.id = k.criado_por_id)
      from public.locacao_consertos k where k.radio_id = r.id
    union all
    select k.volta_dia, k.criado_em, 5, 'Voltou do conserto (' || k.os_numero || ')', null from public.locacao_consertos k where k.radio_id = r.id and k.volta_dia is not null and k.cancelado_em is null
    union all
    select (k.cancelado_em at time zone 'America/Sao_Paulo')::date, k.cancelado_em, 6, 'Envio ao conserto (' || k.os_numero || ') cancelado: ' || coalesce(k.cancelado_motivo, ''), null
      from public.locacao_consertos k where k.radio_id = r.id and k.cancelado_em is not null
    union all
    -- a posição na lista desempata dois fatos do mesmo instante
    select (e.v ->> 'dia')::date, (e.v ->> 'em')::timestamptz, 7 + e.n, e.v ->> 'texto', e.v ->> 'por' from jsonb_array_elements(r.eventos) with ordinality e(v, n)
  ) h;
  return v;
end
$f$;
revoke all on function public.locacao_radio_historico(uuid) from public, anon;
grant execute on function public.locacao_radio_historico(uuid) to authenticated;

create or replace function public.locacao_radio_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  v_series text[]; v_norm text[]; v_dup text; v_modelo text; v_item uuid; v_obs text; v_id uuid; v_n integer;
  r public.locacao_radios; v_dia date; v_motivo text := btrim(coalesce(p ->> 'motivo', '')); v_ultima date; v_evento text;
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
  end if;
  if v_acao in ('tirar_de_uso', 'perder', 'achado') and length(v_motivo) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
  if v_acao in ('tirar_de_uso', 'perder') then
    if exists (select 1 from public.locacao_movimentos m where m.radio_id = r.id and m.volta_dia is null and m.cancelado_em is null) then
      raise exception 'O rádio % está com um cliente. Registre a volta (ou a perda, no contrato).', r.serie using errcode = 'LR027'; end if;
    if exists (select 1 from public.locacao_consertos k where k.radio_id = r.id and k.volta_dia is null and k.cancelado_em is null) then
      raise exception 'O rádio % está no conserto. Confirme a volta do conserto antes.', r.serie using errcode = 'LR071'; end if;
    if r.perdido_em is not null then raise exception 'O rádio % já está dado como perdido.', r.serie using errcode = 'LR074'; end if;
  end if;
  if v_acao = 'tirar_de_uso' then
    update public.locacao_radios set ativo = false, fora_motivo = v_motivo, atualizado_em = now() where id = r.id;
    v_evento := 'Tirado de uso: ' || v_motivo;
  elsif v_acao = 'voltar_ao_uso' then
    update public.locacao_radios set ativo = true, fora_motivo = null, atualizado_em = now() where id = r.id;
    v_evento := 'Voltou ao uso';
  elsif v_acao = 'perder' then
    v_dia := public.locacao_data(p ->> 'dia', 'o dia da perda');
    if v_dia > public.locacao_hoje() then raise exception 'O dia não pode ser no futuro.' using errcode = 'LR043'; end if;
    select greatest((select max(x.volta_dia) from public.locacao_movimentos x where x.radio_id = r.id and x.cancelado_em is null),
                    (select max(k.volta_dia) from public.locacao_consertos k where k.radio_id = r.id and k.cancelado_em is null)) into v_ultima;
    if v_dia < v_ultima then raise exception 'Em % o rádio % ainda não tinha voltado.', to_char(v_dia, 'DD/MM/YYYY'), r.serie using errcode = 'LR061'; end if;
    update public.locacao_radios set perdido_em = v_dia, perdido_motivo = v_motivo, atualizado_em = now() where id = r.id;
    v_evento := 'Dado como perdido (estava na prateleira): ' || v_motivo;
  elsif v_acao = 'achado' then
    if r.perdido_em is null then raise exception 'O rádio % não está dado como perdido.', r.serie using errcode = 'LR075'; end if;
    update public.locacao_radios set perdido_em = null, perdido_motivo = null, atualizado_em = now() where id = r.id;
    v_evento := 'Achado: ' || v_motivo;
  else
    raise exception 'Ação desconhecida.' using errcode = 'LR006';
  end if;
  update public.locacao_radios set eventos = eventos || jsonb_build_array(jsonb_build_object(
           'dia', coalesce(v_dia, public.locacao_hoje()), 'em', clock_timestamp(), 'por', a ->> 'autor', 'texto', v_evento)) where id = r.id;
  return jsonb_build_object('ok', true);
end
$f$;

create or replace function public.locacao_movimento_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  c public.locacao_contratos; v_id uuid; v_ids uuid[]; v_dia date; v_n integer; v_txt text;
  m public.locacao_movimentos; x public.locacao_acessorios; rd public.locacao_radios; rs public.locacao_radios;
  v_tipo text; v_desc text; v_qtd integer; v_saldo integer; v_hoje date := public.locacao_hoje();
  v_sub uuid; v_os text; v_oss text[] := '{}'; v_def record; v_mov uuid; v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
begin
  if a is null or not (a ->> 'gravar')::boolean then raise exception 'Quem registra saída e volta é o Telecom (ou a direção).' using errcode = 'LR003'; end if;
  if v_acao in ('cancelar', 'desfazer_volta') then
    begin v_id := nullif(p ->> 'movimento_id', '')::uuid; exception when others then v_id := null; end;
    select * into m from public.locacao_movimentos where id = v_id for update;
    if m.id is null or m.cancelado_em is not null then raise exception 'Movimento não encontrado ou já cancelado.' using errcode = 'LR050'; end if;
    select * into c from public.locacao_contratos where id = m.contrato_id for update;
    if c.encerrado_em is not null then raise exception 'O contrato % está encerrado. Reabra para corrigir.', c.numero using errcode = 'LR040'; end if;
    if length(v_motivo) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    select * into rd from public.locacao_radios where id = m.radio_id for update;
    if exists (select 1 from public.locacao_consertos k where k.movimento_id = m.id and k.cancelado_em is null) then
      raise exception 'O rádio % foi para o conserto nesta volta. Cancele antes o envio ao conserto.', rd.serie using errcode = 'LR072'; end if;
    if v_acao = 'cancelar' then
      if m.perdido then raise exception 'Este rádio foi dado como perdido. Desfaça a volta antes.' using errcode = 'LR073'; end if;
      update public.locacao_movimentos set cancelado_em = now(), cancelado_motivo = v_motivo where id = m.id;
      perform public.locacao_anotar(c.id, a, 'Saída do rádio ' || rd.serie || ' cancelada: ' || v_motivo);
    else
      if m.volta_dia is null then raise exception 'Este rádio ainda não tem volta.' using errcode = 'LR051'; end if;
      if exists (select 1 from public.locacao_movimentos y where y.radio_id = m.radio_id and y.id <> m.id and y.cancelado_em is null and (y.volta_dia is null or y.saida_dia >= m.volta_dia))
        then raise exception 'O rádio % já saiu de novo depois desta volta.', rd.serie using errcode = 'LR052'; end if;
      if exists (select 1 from public.locacao_consertos k where k.radio_id = m.radio_id and k.cancelado_em is null and (k.volta_dia is null or k.entrada_dia >= m.volta_dia))
        then raise exception 'Depois desta volta o rádio % foi para o conserto.', rd.serie using errcode = 'LR072'; end if;
      if rd.perdido_em is not null and not m.perdido then raise exception 'O rádio % está dado como perdido. Marque como achado antes.', rd.serie using errcode = 'LR074'; end if;
      update public.locacao_movimentos set volta_dia = null, perdido = false where id = m.id;
      if m.perdido then update public.locacao_radios set perdido_em = null, perdido_motivo = null, atualizado_em = now() where id = rd.id; end if;
      perform public.locacao_anotar(c.id, a, case when m.perdido then 'Perda' else 'Volta' end || ' do rádio ' || rd.serie || ' desfeita: ' || v_motivo);
    end if;
    return jsonb_build_object('ok', true);
  end if;
  if v_acao = 'cancelar_acessorio' then
    begin v_id := nullif(p ->> 'acessorio_id', '')::uuid; exception when others then v_id := null; end;
    select * into x from public.locacao_acessorios where id = v_id for update;
    if x.id is null or x.cancelado_em is not null then raise exception 'Lançamento não encontrado ou já cancelado.' using errcode = 'LR050'; end if;
    select * into c from public.locacao_contratos where id = x.contrato_id for update;
    if c.encerrado_em is not null then raise exception 'O contrato % está encerrado. Reabra para corrigir.', c.numero using errcode = 'LR040'; end if;
    if length(v_motivo) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    select coalesce(sum(case when y.tipo = 'saida' then y.quantidade else -y.quantidade end), 0) into v_saldo from public.locacao_acessorios y
     where y.contrato_id = c.id and y.descricao_norm = x.descricao_norm and y.cancelado_em is null and y.id <> x.id;
    if v_saldo < 0 then raise exception 'Cancelar esta saída deixaria mais "%" voltando do que saiu. Cancele a volta primeiro.', x.descricao using errcode = 'LR053'; end if;
    update public.locacao_acessorios set cancelado_em = now(), cancelado_motivo = v_motivo where id = x.id;
    perform public.locacao_anotar(c.id, a, 'Lançamento de acessório cancelado (' || x.descricao || '): ' || v_motivo);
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
  elsif v_acao = 'troca' then
    begin v_sub := nullif(p ->> 'substituto_id', '')::uuid; exception when others then raise exception 'Rádio substituto inválido.' using errcode = 'LR026'; end;
    v_ids := case when v_sub is null then '{}'::uuid[] else array[v_sub] end;
  end if;
  if v_acao in ('saida', 'troca') and coalesce(array_length(v_ids, 1), 0) > 0 then
    perform 1 from public.locacao_radios r where r.id = any(v_ids) order by r.id for update;
    if (select count(*) from public.locacao_radios r where r.id = any(v_ids)) <> array_length(v_ids, 1) then raise exception 'Algum rádio não foi encontrado.' using errcode = 'LR026'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r where r.id = any(v_ids) and not r.ativo;
    if v_txt is not null then raise exception 'Rádio fora de uso: %.', v_txt using errcode = 'LR059'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r where r.id = any(v_ids) and r.perdido_em is not null;
    if v_txt is not null then raise exception 'Rádio dado como perdido: %.', v_txt using errcode = 'LR074'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r join public.locacao_movimentos y on y.radio_id = r.id
     where r.id = any(v_ids) and y.volta_dia is null and y.cancelado_em is null;
    if v_txt is not null then raise exception 'Já está com um cliente: %.', v_txt using errcode = 'LR060'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r join public.locacao_consertos k on k.radio_id = r.id
     where r.id = any(v_ids) and k.volta_dia is null and k.cancelado_em is null;
    if v_txt is not null then raise exception 'Está no conserto: %.', v_txt using errcode = 'LR071'; end if;
    select string_agg(r.serie, ', ') into v_txt from public.locacao_radios r
     where r.id = any(v_ids) and (exists (select 1 from public.locacao_movimentos y where y.radio_id = r.id and y.cancelado_em is null and y.volta_dia > v_dia)
                                  or exists (select 1 from public.locacao_consertos k where k.radio_id = r.id and k.cancelado_em is null and k.volta_dia > v_dia));
    if v_txt is not null then raise exception 'Em % o rádio % ainda não tinha voltado.', to_char(v_dia, 'DD/MM/YYYY'), v_txt using errcode = 'LR061'; end if;
  end if;
  if v_acao = 'saida' then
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
    -- quem voltou com defeito vai para o conserto, cada um com a sua OS
    for v_def in select key, value from jsonb_each_text(coalesce(p -> 'defeitos', '{}'::jsonb)) where btrim(value) <> '' order by key loop
      begin v_mov := v_def.key::uuid; exception when others then raise exception 'Algum rádio com defeito não está na volta.' using errcode = 'LR004'; end;
      if not (v_mov = any(v_ids)) then raise exception 'Algum rádio com defeito não está na volta.' using errcode = 'LR004'; end if;
      select * into m from public.locacao_movimentos where id = v_mov;
      v_os := public.locacao_abrir_conserto(a, m.radio_id, c.id, m.id, c.empresa, v_def.value, v_dia);
      v_oss := v_oss || v_os;
    end loop;
    select string_agg(r.serie, ', ' order by r.serie_norm) into v_txt from public.locacao_movimentos y join public.locacao_radios r on r.id = y.radio_id where y.id = any(v_ids);
    perform public.locacao_anotar(c.id, a, 'Voltaram em ' || to_char(v_dia, 'DD/MM/YYYY') || ': ' || v_txt
      || case when array_length(v_oss, 1) > 0 then ' · para o conserto: ' || array_to_string(v_oss, ', ') else '' end);
    return jsonb_build_object('ok', true, 'voltas', v_n, 'os', to_jsonb(v_oss));
  elsif v_acao in ('troca', 'perda') then
    begin v_id := nullif(p ->> 'movimento_id', '')::uuid; exception when others then v_id := null; end;
    select * into m from public.locacao_movimentos where id = v_id for update;
    if m.id is null or m.contrato_id <> c.id or m.volta_dia is not null or m.cancelado_em is not null then
      raise exception 'Este rádio já voltou ou não é deste contrato. Leia de novo.' using errcode = 'LR004'; end if;
    if m.saida_dia > v_dia then raise exception 'O dia não pode ser antes da saída do rádio.' using errcode = 'LR062'; end if;
    select * into rd from public.locacao_radios where id = m.radio_id for update;
    if v_acao = 'perda' then
      if length(v_motivo) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
      update public.locacao_movimentos set volta_dia = v_dia, perdido = true where id = m.id;
      update public.locacao_radios set perdido_em = v_dia, perdido_motivo = v_motivo, atualizado_em = now() where id = rd.id;
      perform public.locacao_anotar(c.id, a, 'Rádio ' || rd.serie || ' dado como perdido em ' || to_char(v_dia, 'DD/MM/YYYY') || ': ' || v_motivo);
      return jsonb_build_object('ok', true);
    end if;
    update public.locacao_movimentos set volta_dia = v_dia where id = m.id;
    v_os := public.locacao_abrir_conserto(a, m.radio_id, c.id, m.id, c.empresa, p ->> 'defeito', v_dia);
    if v_sub is not null then
      insert into public.locacao_movimentos (contrato_id, radio_id, saida_dia, criado_por_id) values (c.id, v_sub, v_dia, (a ->> 'id')::uuid);
      select * into rs from public.locacao_radios where id = v_sub;
    end if;
    perform public.locacao_anotar(c.id, a, 'Troca em ' || to_char(v_dia, 'DD/MM/YYYY') || ': ' || rd.serie || ' com defeito (' || v_os || '), '
      || case when v_sub is null then 'sem substituto' else 'substituto ' || rs.serie end);
    return jsonb_build_object('ok', true, 'os', jsonb_build_array(v_os));
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'LR006';
end
$f$;

create or replace function public.locacao_conserto_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  k public.locacao_consertos; r public.locacao_radios; v_id uuid; v_dia date; v_ultima date; v_os text; v_status text;
  v_motivo text := btrim(coalesce(p ->> 'motivo', '')); v_agora timestamptz := now();
begin
  if a is null or not (a ->> 'gravar')::boolean then raise exception 'Quem cuida do conserto na locação é o Telecom (ou a direção).' using errcode = 'LR003'; end if;
  if v_acao = 'enviar' then
    begin v_id := nullif(p ->> 'radio_id', '')::uuid; exception when others then v_id := null; end;
    select * into r from public.locacao_radios where id = v_id for update;
    if r.id is null then raise exception 'Rádio não encontrado.' using errcode = 'LR026'; end if;
    if not r.ativo then raise exception 'Rádio fora de uso: %.', r.serie using errcode = 'LR059'; end if;
    if r.perdido_em is not null then raise exception 'Rádio dado como perdido: %.', r.serie using errcode = 'LR074'; end if;
    if exists (select 1 from public.locacao_movimentos m where m.radio_id = r.id and m.volta_dia is null and m.cancelado_em is null) then
      raise exception 'O rádio % está com um cliente: use a troca ou a volta com defeito.', r.serie using errcode = 'LR060'; end if;
    v_dia := public.locacao_data(p ->> 'dia', 'o dia');
    if v_dia > public.locacao_hoje() then raise exception 'O dia não pode ser no futuro.' using errcode = 'LR043'; end if;
    select greatest((select max(x.volta_dia) from public.locacao_movimentos x where x.radio_id = r.id and x.cancelado_em is null),
                    (select max(y.volta_dia) from public.locacao_consertos y where y.radio_id = r.id and y.cancelado_em is null)) into v_ultima;
    if v_dia < v_ultima then raise exception 'Em % o rádio % ainda não tinha voltado.', to_char(v_dia, 'DD/MM/YYYY'), r.serie using errcode = 'LR061'; end if;
    v_os := public.locacao_abrir_conserto(a, r.id, null, null, upper(btrim(coalesce(p ->> 'empresa', ''))), p ->> 'defeito', v_dia);
    return jsonb_build_object('ok', true, 'os', jsonb_build_array(v_os));
  end if;
  begin v_id := nullif(p ->> 'conserto_id', '')::uuid; exception when others then v_id := null; end;
  select * into k from public.locacao_consertos where id = v_id for update;
  if k.id is null or k.volta_dia is not null or k.cancelado_em is not null then raise exception 'Este conserto já foi encerrado. Leia de novo.' using errcode = 'LR079'; end if;
  select o.status into v_status from public.sac_ordens_servico o where o.id = k.os_id for update;
  if v_acao = 'voltou' then
    v_dia := public.locacao_data(p ->> 'dia', 'o dia da volta do conserto');
    if v_dia > public.locacao_hoje() then raise exception 'O dia não pode ser no futuro.' using errcode = 'LR043'; end if;
    if v_dia < k.entrada_dia then raise exception 'A volta não pode ser antes de ir para o conserto (%).', to_char(k.entrada_dia, 'DD/MM/YYYY') using errcode = 'LR062'; end if;
    if v_status is not null and v_status not in ('Concluído', 'Entregue', 'Cancelada') then
      raise exception 'A % ainda está em "%". Peça ao Laboratório para concluir (ou ao SAC para cancelar).', k.os_numero, v_status using errcode = 'LR076'; end if;
    if v_status = 'Concluído' then
      update public.sac_ordens_servico set status = 'Entregue', data_saida = v_agora, nome_retirada_saida = (a ->> 'autor') || ' (voltou à prateleira da locação)', atualizado_em = v_agora where id = k.os_id;
    end if;
    update public.locacao_consertos set volta_dia = v_dia where id = k.id;
    if k.contrato_id is not null then perform public.locacao_anotar(k.contrato_id, a, 'Conserto ' || k.os_numero || ' de volta em ' || to_char(v_dia, 'DD/MM/YYYY')); end if;
    return jsonb_build_object('ok', true);
  elsif v_acao = 'cancelar' then
    if length(v_motivo) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    if v_status is not null and v_status not in ('Aprovado', 'Cancelada') then
      raise exception 'O Laboratório já começou (% em "%"). Peça ao SAC para cancelar a OS e tente de novo.', k.os_numero, v_status using errcode = 'LR077'; end if;
    if v_status = 'Aprovado' then
      update public.sac_ordens_servico set status = 'Cancelada', motivo_cancelamento = 'Envio ao conserto cancelado na locação: ' || v_motivo,
             cancelada_em = v_agora, cancelada_por = a ->> 'autor', atualizado_em = v_agora where id = k.os_id;
      update public.demandas_setoriais set logs_demanda = coalesce(logs_demanda, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
               'texto', 'OS cancelada pela locação: ' || v_motivo, 'usuario', a ->> 'autor', 'hora', v_agora)) where sac_os_id = k.os_id;
    end if;
    update public.locacao_consertos set cancelado_em = v_agora, cancelado_motivo = v_motivo where id = k.id;
    if k.contrato_id is not null then perform public.locacao_anotar(k.contrato_id, a, 'Envio ao conserto (' || k.os_numero || ') cancelado: ' || v_motivo); end if;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'LR006';
end
$f$;
revoke all on function public.locacao_conserto_gravar(jsonb) from public, anon;
grant execute on function public.locacao_conserto_gravar(jsonb) to authenticated;
