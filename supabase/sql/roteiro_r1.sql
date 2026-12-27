-- Roteiro de montagem, fatia R1 (PLANO_ROTEIRO_MONTAGEM.md, 27/12/2026): as etapas de montagem de cada item em cada carro, escritas pela Engenharia.
-- Decisões do Matheus: por carro e item (D1); a Adaptação marca sem travar (D2, fatia R2); tempo previsto por etapa (D3); quem escreve é a Engenharia e o Admin (D4).
-- Gravação só pela função roteiro_gravar; nada se apaga (a etapa tirada fica marcada, porque a R2 guardará as marcas das OPs nela). Foto no bucket privado, pasta roteiros/.
-- Desfazer: roteiro_r1_reverter.sql.

create table public.roteiro_etapas (
  id uuid primary key default gen_random_uuid(),
  veiculo_id uuid not null references public.veiculos(id),
  item_id uuid not null references public.cadastro_itens(id),
  ordem integer not null,
  texto text not null check (char_length(btrim(texto)) between 2 and 600),
  foto text check (foto is null or foto like 'privado:roteiros/%'),
  materiais jsonb not null default '[]'::jsonb check (jsonb_typeof(materiais) = 'array'),
  tempo_min numeric(7, 1) check (tempo_min is null or (tempo_min > 0 and tempo_min <= 10000)),
  removida_em timestamptz,
  removida_por_id uuid,
  criado_em timestamptz not null default now(),
  criado_por_id uuid,
  atualizado_em timestamptz not null default now(),
  atualizado_por_id uuid
);
create index roteiro_etapas_carro_item_idx on public.roteiro_etapas (veiculo_id, item_id, ordem) where removida_em is null;
alter table public.roteiro_etapas enable row level security;
create policy etapa17_le on public.roteiro_etapas for select to authenticated using ((select public.esta_logado()));
revoke all on public.roteiro_etapas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.roteiro_etapas from authenticated;

-- quem chama (a pessoa real é o autor; "Ver como" aparece no nome) e se pode escrever
create or replace function public.roteiro_ator()
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select (
    select jsonb_build_object(
      'id', coalesce((select r.id from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), u.id),
      'autor', case when auth.uid() is distinct from public.uid_efetivo()
                    then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                    else u.nome end,
      'gravar', coalesce((select public.tem_alguma_aba(array['engenharia'])), false))
      from public.auth_usuarios u
     where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
     limit 1
  );
$f$;
revoke all on function public.roteiro_ator() from public, anon, authenticated;

-- os materiais da etapa: só o id vem da tela; código, nome e unidade saem do cadastro
create or replace function public.roteiro_materiais(p jsonb)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare v_ids uuid[]; v_saida jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return '[]'::jsonb; end if;
  if jsonb_array_length(p) > 40 then raise exception 'No máximo 40 materiais por etapa.' using errcode = 'RM006'; end if;
  begin
    select coalesce(array_agg(distinct x::uuid), '{}') into v_ids from jsonb_array_elements_text(p) x;
  exception when others then raise exception 'Material inválido.' using errcode = 'RM006';
  end;
  select coalesce(jsonb_agg(jsonb_build_object('item_id', c.id, 'codigo', c.codigo, 'nome', c.nome, 'unidade', c.unidade) order by c.nome), '[]'::jsonb) into v_saida
    from public.cadastro_itens c where c.id = any (v_ids);
  if jsonb_array_length(v_saida) <> coalesce(array_length(v_ids, 1), 0) then raise exception 'Um dos materiais não está no cadastro.' using errcode = 'RM006'; end if;
  return v_saida;
end
$f$;
revoke all on function public.roteiro_materiais(jsonb) from public, anon, authenticated;

-- a linha no Histórico da estrutura (módulo "estrutura", como as outras mudanças da tela)
create or replace function public.roteiro_anotar(a jsonb, p_tipo text, p_id uuid, p_veiculo uuid, p_item uuid, p_frase text)
returns void language sql security definer set search_path to 'public', 'pg_temp' as $f$
  insert into public.audit_log (user_id, user_nome, module, entity_type, entity_id, change_type, metadata)
  select (a ->> 'id')::uuid, a ->> 'autor', 'estrutura', 'roteiro_etapas', p_id::text, p_tipo,
         jsonb_build_object('veiculo_id', p_veiculo, 'item_id', p_item,
           'descricao', 'Roteiro de montagem · ' || coalesce((select c.nome from public.cadastro_itens c where c.id = p_item), 'item') || ' no '
             || coalesce((select v.nome_exibicao from public.veiculos v where v.id = p_veiculo), 'veículo') || ': ' || p_frase);
$f$;
revoke all on function public.roteiro_anotar(jsonb, text, uuid, uuid, uuid, text) from public, anon, authenticated;

create or replace function public.roteiro_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.roteiro_ator();
  v_acao text := p ->> 'acao';
  v_id uuid; v_veiculo uuid; v_item uuid; v_de_veiculo uuid; v_de_item uuid;
  e public.roteiro_etapas; o public.roteiro_etapas;
  v_texto text; v_foto text; v_tempo numeric; v_mat jsonb; v_ordem integer; v_n integer := 0; x jsonb;
begin
  if a is null or not (a ->> 'gravar')::boolean then raise exception 'Quem escreve o roteiro é a Engenharia (ou a direção).' using errcode = 'RM001'; end if;

  begin
    v_id := nullif(p ->> 'id', '')::uuid;
    v_veiculo := nullif(p ->> 'veiculo_id', '')::uuid;
    v_item := nullif(p ->> 'item_id', '')::uuid;
    v_de_veiculo := nullif(p ->> 'de_veiculo_id', '')::uuid;
    v_de_item := nullif(p ->> 'de_item_id', '')::uuid;
  exception when others then raise exception 'Pedido inválido.' using errcode = 'RM002';
  end;

  -- remover e mover partem da etapa; o carro e o item saem dela
  if v_acao in ('remover', 'mover') or (v_acao = 'salvar' and v_id is not null) then
    select * into e from public.roteiro_etapas where id = v_id and removida_em is null;
    if e.id is null then raise exception 'Etapa não encontrada (alguém pode ter tirado). Leia de novo.' using errcode = 'RM003'; end if;
    v_veiculo := e.veiculo_id; v_item := e.item_id;
  end if;
  if v_veiculo is null or v_item is null then raise exception 'Escolha o carro e o item.' using errcode = 'RM002'; end if;
  if not exists (select 1 from public.veiculos where id = v_veiculo) then raise exception 'Veículo não encontrado.' using errcode = 'RM002'; end if;
  if not exists (select 1 from public.cadastro_itens where id = v_item) then raise exception 'Item não encontrado.' using errcode = 'RM002'; end if;
  -- uma mudança de cada vez no mesmo carro e item: a ordem não se embaralha
  perform pg_advisory_xact_lock(hashtextextended('roteiro:' || v_veiculo || ':' || v_item, 0));
  if e.id is not null then
    select * into e from public.roteiro_etapas where id = e.id and removida_em is null for update;
    if e.id is null then raise exception 'Etapa não encontrada (alguém pode ter tirado). Leia de novo.' using errcode = 'RM003'; end if;
    if v_acao in ('salvar', 'remover') and (p ->> 'atualizado_em')::timestamptz is distinct from e.atualizado_em then
      raise exception 'Outra pessoa mudou esta etapa. Leia de novo.' using errcode = 'RM004';
    end if;
  end if;

  if v_acao = 'salvar' then
    v_texto := btrim(coalesce(p ->> 'texto', ''));
    if char_length(v_texto) < 2 or char_length(v_texto) > 600 then raise exception 'Escreva a etapa (de 2 a 600 letras).' using errcode = 'RM005'; end if;
    begin v_tempo := nullif(btrim(coalesce(p ->> 'tempo_min', '')), '')::numeric; exception when others then raise exception 'Tempo inválido.' using errcode = 'RM007'; end;
    if v_tempo is not null and (v_tempo <= 0 or v_tempo > 10000) then raise exception 'O tempo é em minutos, maior que zero.' using errcode = 'RM007'; end if;
    v_foto := nullif(btrim(coalesce(p ->> 'foto', '')), '');
    if v_foto is not null and v_foto not like 'privado:roteiros/%' then raise exception 'Foto inválida.' using errcode = 'RM008'; end if;
    v_mat := public.roteiro_materiais(p -> 'materiais');
    if e.id is null then
      select coalesce(max(ordem), 0) + 1 into v_ordem from public.roteiro_etapas where veiculo_id = v_veiculo and item_id = v_item and removida_em is null;
      if v_ordem > 200 then raise exception 'No máximo 200 etapas por item.' using errcode = 'RM009'; end if;
      insert into public.roteiro_etapas (veiculo_id, item_id, ordem, texto, foto, materiais, tempo_min, criado_por_id, atualizado_por_id)
      values (v_veiculo, v_item, v_ordem, v_texto, v_foto, v_mat, round(v_tempo, 1), (a ->> 'id')::uuid, (a ->> 'id')::uuid) returning * into e;
      perform public.roteiro_anotar(a, 'CREATE', e.id, v_veiculo, v_item, 'etapa ' || v_ordem || ' escrita');
    else
      update public.roteiro_etapas set texto = v_texto, foto = v_foto, materiais = v_mat, tempo_min = round(v_tempo, 1), atualizado_em = clock_timestamp(), atualizado_por_id = (a ->> 'id')::uuid
       where id = e.id returning * into e;
      perform public.roteiro_anotar(a, 'UPDATE', e.id, v_veiculo, v_item, 'etapa ' || e.ordem || ' mudada');
    end if;
    return jsonb_build_object('ok', true, 'id', e.id);

  elsif v_acao = 'remover' then
    update public.roteiro_etapas set removida_em = now(), removida_por_id = (a ->> 'id')::uuid, atualizado_em = clock_timestamp() where id = e.id;
    update public.roteiro_etapas set ordem = ordem - 1 where veiculo_id = v_veiculo and item_id = v_item and removida_em is null and ordem > e.ordem;
    perform public.roteiro_anotar(a, 'DELETE', e.id, v_veiculo, v_item, 'etapa ' || e.ordem || ' tirada: ' || left(e.texto, 80));
    return jsonb_build_object('ok', true);

  elsif v_acao = 'mover' then
    if p ->> 'para' = 'cima' then
      select * into o from public.roteiro_etapas where veiculo_id = v_veiculo and item_id = v_item and removida_em is null and ordem < e.ordem order by ordem desc limit 1 for update;
    elsif p ->> 'para' = 'baixo' then
      select * into o from public.roteiro_etapas where veiculo_id = v_veiculo and item_id = v_item and removida_em is null and ordem > e.ordem order by ordem limit 1 for update;
    else raise exception 'Pedido inválido.' using errcode = 'RM002';
    end if;
    if o.id is null then return jsonb_build_object('ok', true, 'ja_na_ponta', true); end if;
    update public.roteiro_etapas set ordem = o.ordem where id = e.id;
    update public.roteiro_etapas set ordem = e.ordem where id = o.id;
    perform public.roteiro_anotar(a, 'UPDATE', e.id, v_veiculo, v_item, 'ordem mudada (etapa ' || e.ordem || ' para ' || o.ordem || ')');
    return jsonb_build_object('ok', true);

  elsif v_acao in ('varias', 'copiar') then
    select coalesce(max(ordem), 0) into v_ordem from public.roteiro_etapas where veiculo_id = v_veiculo and item_id = v_item and removida_em is null;
    if v_acao = 'varias' then
      if p -> 'etapas' is null or jsonb_typeof(p -> 'etapas') <> 'array' or jsonb_array_length(p -> 'etapas') = 0 then raise exception 'Nada para incluir.' using errcode = 'RM002'; end if;
      if v_ordem + jsonb_array_length(p -> 'etapas') > 200 then raise exception 'No máximo 200 etapas por item.' using errcode = 'RM009'; end if;
      for x in select value from jsonb_array_elements(p -> 'etapas') loop
        v_texto := btrim(coalesce(x ->> 'texto', ''));
        if char_length(v_texto) < 2 or char_length(v_texto) > 600 then raise exception 'Cada etapa precisa de 2 a 600 letras.' using errcode = 'RM005'; end if;
        v_ordem := v_ordem + 1; v_n := v_n + 1;
        insert into public.roteiro_etapas (veiculo_id, item_id, ordem, texto, criado_por_id, atualizado_por_id)
        values (v_veiculo, v_item, v_ordem, v_texto, (a ->> 'id')::uuid, (a ->> 'id')::uuid);
      end loop;
    else
      if v_de_veiculo is null or v_de_item is null then raise exception 'Escolha de onde copiar.' using errcode = 'RM002'; end if;
      if v_de_veiculo = v_veiculo and v_de_item = v_item then raise exception 'Escolha outro carro ou outro item para copiar.' using errcode = 'RM002'; end if;
      select count(*) into v_n from public.roteiro_etapas where veiculo_id = v_de_veiculo and item_id = v_de_item and removida_em is null;
      if v_n = 0 then raise exception 'O carro e item escolhidos não têm roteiro.' using errcode = 'RM010'; end if;
      if v_ordem + v_n > 200 then raise exception 'No máximo 200 etapas por item.' using errcode = 'RM009'; end if;
      insert into public.roteiro_etapas (veiculo_id, item_id, ordem, texto, foto, materiais, tempo_min, criado_por_id, atualizado_por_id)
      select v_veiculo, v_item, v_ordem + row_number() over (order by s.ordem), s.texto, s.foto, s.materiais, s.tempo_min, (a ->> 'id')::uuid, (a ->> 'id')::uuid
        from public.roteiro_etapas s where s.veiculo_id = v_de_veiculo and s.item_id = v_de_item and s.removida_em is null;
    end if;
    perform public.roteiro_anotar(a, 'CREATE', v_item, v_veiculo, v_item, v_n || case when v_acao = 'copiar' then ' etapa(s) copiada(s)' else ' etapa(s) incluída(s)' end);
    return jsonb_build_object('ok', true, 'incluidas', v_n);
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'RM002';
end
$f$;
revoke all on function public.roteiro_gravar(jsonb) from public, anon;
grant execute on function public.roteiro_gravar(jsonb) to authenticated;

-- as fotos: só a Engenharia (ou a direção) envia para a pasta roteiros/; ler segue a regra de sempre (quem entrou)
drop policy if exists "acn-privado roteiros envio" on storage.objects;
create policy "acn-privado roteiros envio" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'acn-privado' or name not like 'roteiros/%' or (select public.tem_alguma_aba(array['engenharia'])));
