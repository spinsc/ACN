-- Carga das contas em aberto do Focco (24/12/2026; plano local MODULO_FISCAL/PLANO_CARGA_FOCCO.md). Decisões do Matheus Spinelli:
--   1) entram as contas a pagar e a receber em aberto (e as pagas de dezembro servem para "já pago", pela função que já existe);
--   2) a que já existe no sistema (mesma empresa, fornecedor ou cliente, nota e valor) não entra;
--   3) só vencimento de 01/12/2026 em diante;
--   4) faz a carga quem vê as contas (aba Financeiro e "Ver valores") e o Admin;
--   5) se depois chegar o XML da nota de uma conta que veio do Focco, a nota substitui (a do Focco é cancelada). A programada ou paga fica, e a da nota é que sai.
-- Nada de dado existente é mexido ao aplicar.

-- ═══ O registro de cada carga ═══════════════════════════════════════════════════════════════
create sequence if not exists public.financeiro_cargas_seq;
create table if not exists public.financeiro_cargas (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('CG-' || lpad(nextval('public.financeiro_cargas_seq')::text, 4, '0')),
  tipo text not null check (tipo in ('pagar', 'receber')),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  arquivo_nome text,
  linhas integer not null default 0,
  criadas integer not null default 0,
  repetidas integer not null default 0,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  criado_por_nome text,
  desfeita_em timestamptz,
  desfeita_por_nome text,
  desfeita_motivo text,
  desfeitas integer
);
alter table public.financeiro_cargas enable row level security;
drop policy if exists etapa17_valores on public.financeiro_cargas;
create policy etapa17_valores on public.financeiro_cargas for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
revoke all on public.financeiro_cargas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_cargas from authenticated;
revoke all on sequence public.financeiro_cargas_seq from anon, public, authenticated;

alter table public.financeiro_titulos add column if not exists carga_id uuid references public.financeiro_cargas(id);
alter table public.financeiro_receber add column if not exists carga_id uuid references public.financeiro_cargas(id);
create index if not exists financeiro_titulos_carga_idx on public.financeiro_titulos (carga_id) where carga_id is not null;
create index if not exists financeiro_receber_carga_idx on public.financeiro_receber (carga_id) where carga_id is not null;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check check (origem in
  ('nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa', 'terceiro', 'cte_parcela', 'cte_sem_parcela', 'cte_dividida', 'viagem_verba', 'cartao_fatura', 'carga_focco'));

-- Quando é o mesmo fornecedor ou cliente: pelo CNPJ/CPF quando os dois têm; sem ele, o número da nota não basta (repete entre empresas): o nome ou o valor também tem de bater
create or replace function public.financeiro_carga_mesmo_credor(p_doc_a text, p_doc_b text, p_nome_a text, p_nome_b text, p_valor_a numeric, p_valor_b numeric)
returns boolean
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  select case
    when regexp_replace(coalesce(p_doc_a, ''), '\D', '', 'g') <> '' and regexp_replace(coalesce(p_doc_b, ''), '\D', '', 'g') <> ''
      then regexp_replace(p_doc_a, '\D', '', 'g') = regexp_replace(p_doc_b, '\D', '', 'g')
    else upper(btrim(coalesce(p_nome_a, ''))) = upper(btrim(coalesce(p_nome_b, ''))) or abs(p_valor_a - p_valor_b) < 0.005
  end;
$$;
revoke all on function public.financeiro_carga_mesmo_credor(text, text, text, text, numeric, numeric) from public, anon, authenticated;

-- ═══ A carga (tudo ou nada) ═════════════════════════════════════════════════════════════════
-- Com simular = true só CONFERE (nada é gravado) e devolve, linha a linha, o que entraria e o que já está no sistema (com o número da conta).
-- p = { tipo: 'pagar'|'receber', empresa: 'ACN'|'DETECH', arquivo, simular, itens: [{ linha, nome, doc, numero, parcela, parcela_texto, emissao, vencimento, valor }] } (até 2.000)
create or replace function public.financeiro_carga_focco(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_tipo text := coalesce(p ->> 'tipo', '');
  v_empresa text := coalesce(p ->> 'empresa', '');
  v_arquivo text := left(btrim(coalesce(p ->> 'arquivo', '')), 200);
  v_itens jsonb := p -> 'itens';
  v_it jsonb; v_linha int; v_cred text; v_doc text; v_num bigint; v_parc int; v_parc_t text; v_emis date; v_venc date; v_valor numeric;
  v_ator uuid; v_nome text; v_agora timestamptz := clock_timestamp(); v_carga uuid; v_numero text; v_id uuid; v_achou uuid;
  v_vistos uuid[] := '{}'; v_i int := 0; v_criadas int := 0; v_repetidas int := 0; v_forn uuid; v_cli uuid; v_entre boolean;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_simular boolean := coalesce(p ->> 'simular', '') = 'true'; v_lista jsonb := '[]'::jsonb; v_ja text;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: a carga é do Financeiro (com "Ver valores") e do Admin.' using errcode = 'FC001';
  end if;
  if v_tipo not in ('pagar', 'receber') then raise exception 'Diga se a planilha é de contas a pagar ou a receber.' using errcode = 'FC002'; end if;
  if not exists (select 1 from public.fiscal_emitentes m where m.codigo = v_empresa) then raise exception 'Escolha a empresa da planilha.' using errcode = 'FC003'; end if;
  if jsonb_typeof(v_itens) is distinct from 'array' or jsonb_array_length(v_itens) = 0 or jsonb_array_length(v_itens) > 2000 then
    raise exception 'São de 1 a 2.000 contas por carga. Divida a planilha.' using errcode = 'FC004';
  end if;
  perform pg_advisory_xact_lock(hashtext('financeiro_carga_focco:' || v_tipo || v_empresa));   -- dois cliques não carregam duas vezes
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');
  if not v_simular then
    insert into public.financeiro_cargas (tipo, empresa, arquivo_nome, linhas, criado_por_id, criado_por_nome)
    values (v_tipo, v_empresa, nullif(v_arquivo, ''), jsonb_array_length(v_itens), v_ator, v_nome) returning id, numero into v_carga, v_numero;
  end if;

  for v_it in select * from jsonb_array_elements(v_itens) loop
    v_linha := null; v_i := v_i + 1;
    begin
      v_linha := nullif(v_it ->> 'linha', '')::int;
      v_cred := btrim(coalesce(v_it ->> 'nome', ''));
      v_doc := nullif(regexp_replace(coalesce(v_it ->> 'doc', ''), '\D', '', 'g'), '');
      v_num := nullif(regexp_replace(coalesce(v_it ->> 'numero', ''), '\D', '', 'g'), '')::bigint;
      v_parc := nullif(v_it ->> 'parcela', '')::int;
      v_parc_t := nullif(left(btrim(coalesce(v_it ->> 'parcela_texto', '')), 20), '');
      v_emis := nullif(v_it ->> 'emissao', '')::date;
      v_venc := nullif(v_it ->> 'vencimento', '')::date;
      v_valor := nullif(v_it ->> 'valor', '')::numeric;
    exception when others then
      raise exception 'Linha % da planilha: há um número ou uma data que não entendi. Nada foi carregado.', coalesce(v_linha::text, '?') using errcode = 'FC010';
    end;
    if v_doc is not null and length(v_doc) not in (11, 14) then v_doc := null; end if;
    if length(v_cred) < 2 then raise exception 'Linha % da planilha: falta o nome. Nada foi carregado.', coalesce(v_linha::text, '?') using errcode = 'FC011'; end if;
    if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) then raise exception 'Linha % da planilha: o valor tem de ser maior que zero. Nada foi carregado.', coalesce(v_linha::text, '?') using errcode = 'FC012'; end if;
    if v_venc is null or v_venc < date '2026-12-01' then raise exception 'Linha % da planilha: só entra vencimento de 01/12/2026 em diante. Nada foi carregado.', coalesce(v_linha::text, '?') using errcode = 'FC013'; end if;
    if v_venc > v_hoje + 1830 then raise exception 'Linha % da planilha: vencimento longe demais. Confira. Nada foi carregado.', coalesce(v_linha::text, '?') using errcode = 'FC014'; end if;

    -- já existe? (mesma empresa, nota e valor, e o mesmo documento quando os dois têm; sem nota, documento ou nome, valor e vencimento). Cada conta do sistema casa com uma linha só.
    v_achou := null;
    if v_tipo = 'pagar' then
      select t.id into v_achou from public.financeiro_titulos t
       where t.empresa = v_empresa and not (t.id = any (v_vistos)) and abs(t.valor - v_valor) < 0.005
         and not (t.situacao = 'cancelado' and (t.cancelado_origem = 'troca' or t.carga_id is not null))
         and case when v_num is not null then t.nota_numero = v_num and (v_doc is null or t.credor_doc is null or regexp_replace(t.credor_doc, '\D', '', 'g') = v_doc)
                  else t.vencimento = v_venc and ((v_doc is not null and regexp_replace(coalesce(t.credor_doc, ''), '\D', '', 'g') = v_doc) or upper(btrim(t.credor_nome)) = upper(v_cred)) end
       order by (t.vencimento = v_venc) desc, t.criado_em limit 1;
    else
      select t.id into v_achou from public.financeiro_receber t
       where t.empresa = v_empresa and not (t.id = any (v_vistos)) and abs(t.valor - v_valor) < 0.005
         and not (t.situacao = 'cancelado' and t.carga_id is not null)
         and case when v_num is not null then t.nota_numero = v_num and (v_doc is null or t.cliente_doc is null or t.cliente_doc = v_doc)
                  else t.vencimento = v_venc and ((v_doc is not null and t.cliente_doc = v_doc) or upper(btrim(t.cliente_nome)) = upper(v_cred)) end
       order by (t.vencimento = v_venc) desc, t.criado_em limit 1;
    end if;
    if v_achou is not null then
      v_vistos := v_vistos || v_achou;
      v_repetidas := v_repetidas + 1;
      if v_simular then
        if v_tipo = 'pagar' then select t.numero into v_ja from public.financeiro_titulos t where t.id = v_achou;
        else select t.numero into v_ja from public.financeiro_receber t where t.id = v_achou; end if;
        v_lista := v_lista || jsonb_build_object('linha', v_linha, 'situacao', 'repetida', 'numero', v_ja);
      end if;
      continue;
    end if;
    if v_simular then
      v_criadas := v_criadas + 1;
      v_lista := v_lista || jsonb_build_object('linha', v_linha, 'situacao', 'entra');
      continue;
    end if;

    v_entre := v_doc is not null and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = v_doc);
    if v_tipo = 'pagar' then
      v_forn := null;
      if v_doc is not null then
        select f.id into v_forn from public.compras_fornecedores f where regexp_replace(coalesce(f.cnpj_cpf, ''), '\D', '', 'g') = v_doc order by f.ativo desc limit 1;
      end if;
      insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcela_numero, fornecedor_id, credor_nome, credor_doc, entre_empresas,
        nota_numero, emissao_dia, vencimento, vencimento_original, vencimento_a_confirmar, valor, carga_id, historico)
      values (v_empresa, 'carga_focco', 'focco:' || v_carga || ':' || v_i, coalesce(v_parc, 0), v_parc_t, v_forn, v_cred, v_doc, v_entre,
        v_num, v_emis, v_venc, v_venc, false, v_valor, v_carga,
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criado',
          'texto', 'Veio do Focco (carga ' || v_numero || coalesce(', linha ' || v_linha, '') || ').')))
      returning id into v_id;
    else
      v_cli := null;
      if v_doc is not null then
        select c.id into v_cli from public.clientes c where regexp_replace(coalesce(c.documento, ''), '\D', '', 'g') = v_doc order by c.criado_em limit 1;
      end if;
      insert into public.financeiro_receber (empresa, origem, cliente_id, cliente_nome, cliente_doc, entre_empresas, nota_numero, emissao_dia, vencimento, valor, parcela_n, parcela_numero, carga_id, historico)
      values (v_empresa, 'manual', v_cli, v_cred, v_doc, v_entre, v_num, v_emis, v_venc, v_valor, coalesce(v_parc, 0), v_parc_t, v_carga,
        jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criado',
          'texto', 'Veio do Focco (carga ' || v_numero || coalesce(', linha ' || v_linha, '') || ').')))
      returning id into v_id;
    end if;
    v_vistos := v_vistos || v_id;   -- duas linhas iguais da planilha são duas contas
    v_criadas := v_criadas + 1;
  end loop;

  if v_simular then
    return jsonb_build_object('ok', true, 'simulado', true, 'criadas', v_criadas, 'repetidas', v_repetidas, 'linhas', v_lista);
  end if;

  if v_criadas = 0 then
    raise exception 'Nada novo para carregar: as % linha(s) já estavam no sistema.', v_repetidas using errcode = 'FC020';
  end if;
  update public.financeiro_cargas set criadas = v_criadas, repetidas = v_repetidas where id = v_carga;
  return jsonb_build_object('ok', true, 'id', v_carga, 'numero', v_numero, 'criadas', v_criadas, 'repetidas', v_repetidas);
end;
$$;
revoke all on function public.financeiro_carga_focco(jsonb) from public, anon;
grant execute on function public.financeiro_carga_focco(jsonb) to authenticated;

-- ═══ Desfazer uma carga: cancela o que ninguém tocou (programado, pago, recebido, antecipado ou em borderô fica) ═══
create or replace function public.financeiro_carga_focco_desfazer(p_id uuid, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  c public.financeiro_cargas%rowtype; v_motivo text := btrim(coalesce(p_motivo, '')); v_ator uuid; v_nome text;
  v_agora timestamptz := clock_timestamp(); v_n int := 0; v_ficam int := 0; v_texto text;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: a carga é do Financeiro (com "Ver valores") e do Admin.' using errcode = 'FC001';
  end if;
  if length(v_motivo) < 5 then raise exception 'Diga o motivo de desfazer a carga (5 letras ou mais).' using errcode = 'FC030'; end if;
  select * into c from public.financeiro_cargas where id = p_id for update;
  if not found then raise exception 'Não encontrei esta carga. Atualize a tela.' using errcode = 'FC031'; end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');
  v_texto := 'Carga ' || c.numero || ' desfeita: ' || v_motivo;
  if c.tipo = 'pagar' then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_texto, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado', 'texto', v_texto))
     where t.carga_id = p_id and t.situacao = 'aberto' and t.programado_para is null;
    get diagnostics v_n = row_count;
    select count(*) into v_ficam from public.financeiro_titulos t where t.carga_id = p_id and t.situacao <> 'cancelado';
  else
    update public.financeiro_receber t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_texto, cancelado_origem = 'pessoa', atualizado_em = v_agora,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado', 'texto', v_texto))
     where t.carga_id = p_id and t.situacao = 'aberto' and t.onde <> 'antecipado' and t.bordero_id is null
       and not exists (select 1 from public.financeiro_receber_baixas b where b.titulo_id = t.id and b.estornada_em is null);
    get diagnostics v_n = row_count;
    select count(*) into v_ficam from public.financeiro_receber t where t.carga_id = p_id and t.situacao <> 'cancelado';
  end if;
  if v_n = 0 then raise exception 'Não há nada a desfazer nesta carga: o que sobrou já foi programado, pago, recebido ou cancelado.' using errcode = 'FC032'; end if;
  update public.financeiro_cargas set desfeita_em = v_agora, desfeita_por_nome = v_nome, desfeita_motivo = v_motivo, desfeitas = coalesce(desfeitas, 0) + v_n where id = p_id;
  return jsonb_build_object('ok', true, 'desfeitas', v_n, 'ficaram', v_ficam);
end;
$$;
revoke all on function public.financeiro_carga_focco_desfazer(uuid, text) from public, anon;
grant execute on function public.financeiro_carga_focco_desfazer(uuid, text) to authenticated;

-- ═══ A nota substitui: contas a pagar ═══════════════════════════════════════════════════════
create or replace function public.financeiro_carga_nota_chegou_pagar()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_agora timestamptz := clock_timestamp(); v_presa public.financeiro_titulos%rowtype; v_venc date; v_texto text; v_origem text; v_ids uuid[];
begin
  if new.nota_numero is null then return null; end if;
  -- paga no cartão (a nota já nasce cancelada): a do Focco também não se paga de novo
  if new.situacao <> 'aberto' and new.cancelado_origem is distinct from 'cartao' then return null; end if;
  select coalesce(array_agg(f.id), '{}') into v_ids from public.financeiro_titulos f
   where f.carga_id is not null and f.empresa = new.empresa and f.nota_numero = new.nota_numero
     and not (f.situacao = 'cancelado' and f.cancelado_origem = 'pessoa')
     and public.financeiro_carga_mesmo_credor(f.credor_doc, new.credor_doc, f.credor_nome, new.credor_nome, f.valor, new.valor);
  if cardinality(v_ids) = 0 then return null; end if;

  if new.situacao = 'aberto' then
    -- 1) a do Focco já programada ou paga fica; a da nota é que sai (uma para cada, respeitando o número da parcela)
    select f.* into v_presa from public.financeiro_titulos f
     where f.id = any (v_ids) and (f.situacao = 'pago' or (f.situacao = 'aberto' and f.programado_para is not null))
       and (abs(f.valor - new.valor) < 0.005 or (new.origem = 'nota_sem_parcela'
            and (select sum(g.valor) from public.financeiro_titulos g where g.id = any (v_ids) and g.situacao <> 'cancelado') >= new.valor - 0.005))
       and (f.parcela_n = 0 or new.parcela_n = 0 or f.parcela_n = new.parcela_n
            or not exists (select 1 from public.financeiro_titulos x where x.chave = new.chave and x.parcela_n = f.parcela_n and abs(x.valor - f.valor) < 0.005))
       and not exists (select 1 from public.financeiro_titulos x where x.chave = new.chave and x.cancelado_motivo like '%(' || f.numero || ')%')
     order by f.parcela_n limit 1;
    if found then
      v_texto := 'Já estava no sistema pela carga do Focco (' || v_presa.numero || ').';
      update public.financeiro_titulos
         set situacao = 'cancelado', cancelado_em = v_agora, cancelado_motivo = v_texto, cancelado_origem = 'troca', atualizado_em = v_agora,
             historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', v_texto))
       where id = new.id and situacao = 'aberto';
      return null;
    end if;
    -- 2) quando a nota não traz o vencimento, aproveita o que veio do Focco
    if new.vencimento_a_confirmar then
      select f.vencimento into v_venc from public.financeiro_titulos f
       where f.id = any (v_ids) and abs(f.valor - new.valor) < 0.005
       order by (f.parcela_n = new.parcela_n) desc, f.vencimento limit 1;
      if v_venc is not null then
        update public.financeiro_titulos set vencimento = v_venc, vencimento_a_confirmar = false, atualizado_em = v_agora,
               historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'vencimento', 'texto', 'Vencimento aproveitado da conta que veio do Focco.'))
         where id = new.id and situacao = 'aberto';
      end if;
    end if;
  end if;

  -- 3) a nota substitui as do Focco que ninguém programou nem pagou
  if new.situacao = 'aberto' then
    v_origem := 'nota'; v_texto := 'A nota chegou: a conta passa a ser a que nasceu do XML.';
  else
    v_origem := 'cartao'; v_texto := 'A nota chegou e a compra foi paga no cartão: vai na fatura.';
  end if;
  update public.financeiro_titulos f
     set situacao = 'cancelado', cancelado_em = v_agora, cancelado_motivo = v_texto, cancelado_origem = v_origem, atualizado_em = v_agora,
         historico = f.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', v_texto))
   where f.id = any (v_ids) and f.situacao = 'aberto' and f.programado_para is null;
  return null;
end;
$$;
revoke all on function public.financeiro_carga_nota_chegou_pagar() from public, anon, authenticated;
drop trigger if exists financeiro_carga_nota_chegou on public.financeiro_titulos;
create trigger financeiro_carga_nota_chegou after insert on public.financeiro_titulos
  for each row when (new.origem in ('nota_parcela', 'nota_sem_parcela')) execute function public.financeiro_carga_nota_chegou_pagar();

-- ═══ A nota substitui: contas a receber ═════════════════════════════════════════════════════
-- A conta vinda do Focco que ainda não tem dinheiro, antecipação nem borderô pode dar lugar à da nota
create or replace function public.financeiro_carga_substituivel(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((select t.carga_id is not null and t.onde <> 'antecipado' and t.bordero_id is null
                     and not exists (select 1 from public.financeiro_receber_baixas b where b.titulo_id = t.id and b.estornada_em is null)
                     from public.financeiro_receber t where t.id = p_id), false);
$$;
revoke all on function public.financeiro_carga_substituivel(uuid) from public, anon, authenticated;

create or replace function public.financeiro_carga_nota_chegou_receber()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_agora timestamptz := clock_timestamp(); v_venc date; v_ids uuid[];
begin
  if new.nota_numero is null then return null; end if;
  select coalesce(array_agg(f.id), '{}') into v_ids from public.financeiro_receber f
   where f.carga_id is not null and f.empresa = new.empresa and f.nota_numero = new.nota_numero
     and not (f.situacao = 'cancelado' and f.cancelado_origem = 'pessoa')
     and public.financeiro_carga_mesmo_credor(f.cliente_doc, new.cliente_doc, f.cliente_nome, new.cliente_nome, f.valor, new.valor);
  if cardinality(v_ids) = 0 then return null; end if;
  if new.vencimento is null or new.vencimento_a_confirmar then
    select f.vencimento into v_venc from public.financeiro_receber f
     where f.id = any (v_ids) and abs(f.valor - new.valor) < 0.005
     order by (f.parcela_n = new.parcela_n) desc, f.vencimento limit 1;
    if v_venc is not null then
      update public.financeiro_receber set vencimento = v_venc, vencimento_a_confirmar = false, atualizado_em = v_agora,
             historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'vencimento', 'texto', 'Vencimento aproveitado da conta que veio do Focco.'))
       where id = new.id;
    end if;
  end if;
  update public.financeiro_receber f
     set situacao = 'cancelado', cancelado_em = v_agora, cancelado_motivo = 'A nota chegou: a conta passa a ser a que nasceu do XML.', cancelado_origem = 'nota', atualizado_em = v_agora,
         historico = f.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'A nota chegou: a conta passa a ser a que nasceu do XML.'))
   where f.id = any (v_ids) and f.situacao = 'aberto' and public.financeiro_carga_substituivel(f.id);
  return null;
end;
$$;
revoke all on function public.financeiro_carga_nota_chegou_receber() from public, anon, authenticated;
drop trigger if exists financeiro_carga_nota_chegou on public.financeiro_receber;
create trigger financeiro_carga_nota_chegou after insert on public.financeiro_receber
  for each row when (new.origem in ('nota_parcela', 'nota_sem_parcela')) execute function public.financeiro_carga_nota_chegou_receber();

-- a conta lançada à mão continua segurando a nota; a do Focco (sem dinheiro) não segura. E a leitura diz qual veio do Focco.
do $$
declare
  d text; a text; n int;
begin
  d := pg_get_functiondef('public.financeiro_receber_sincronizar(text)'::regprocedure);
  if d not like '%financeiro_carga_substituivel%' then
    a := 't.origem = ''manual'' and t.situacao <> ''cancelado'' and t.empresa = v_empresa';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 2 then raise exception 'financeiro_receber_sincronizar mudou: esperava 2 pontos, achei %', n; end if;
    execute replace(d, a, 't.origem = ''manual'' and not public.financeiro_carga_substituivel(t.id) and t.situacao <> ''cancelado'' and t.empresa = v_empresa');
  end if;
  d := pg_get_functiondef('public.financeiro_receber_ler(uuid[])'::regprocedure);
  if d not like '%do_focco%' then
    a := '''origem'', t.origem,';
    if position(a in d) = 0 then raise exception 'financeiro_receber_ler mudou: não achei o ponto da origem'; end if;
    execute replace(d, a, a || ' ''do_focco'', t.carga_id is not null,');
  end if;
end $$;
