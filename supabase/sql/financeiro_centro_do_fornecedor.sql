-- Centro de custo nas contas que vêm de nota, marcado UMA vez por fornecedor (25/12/2026, decisão do Matheus Spinelli em 25/12/2026).
-- A pessoa diz, por fornecedor, o centro de custo e se as compras dele passam pelo Compras. Só a nota de quem NÃO passa soma no painel dos centros (a de quem passa já soma pelo
-- pedido). A marca grava o rateio nas contas de nota dos meses ABERTOS do fornecedor (mês fechado não muda) e nas que nascerem depois. Nota ligada a um pedido de compra nunca soma
-- duas vezes. Nada se apaga: a marca guarda o histórico.

create table if not exists public.financeiro_fornecedor_centros (
  documento text primary key check (documento ~ '^([0-9]{11}|[0-9]{14})$'),
  fornecedor_nome text,
  centro_custo_id uuid references public.centros_custo(id),
  passa_pelo_compras boolean not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por_id uuid,
  atualizado_por_nome text,
  historico jsonb not null default '[]'::jsonb
);
alter table public.financeiro_fornecedor_centros enable row level security;
revoke all on public.financeiro_fornecedor_centros from anon, public;
revoke insert, update, delete, truncate on public.financeiro_fornecedor_centros from authenticated;
drop policy if exists financeiro_fornecedor_centros_le on public.financeiro_fornecedor_centros;
create policy financeiro_fornecedor_centros_le on public.financeiro_fornecedor_centros for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));

-- O rateio que a marca dá a uma conta: nulo quando as compras passam pelo Compras ou não há centro.
create or replace function public.financeiro_rateio_do_fornecedor(p_documento text)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_array(jsonb_build_object('centro_custo_id', f.centro_custo_id, 'percentual', 100))
    from public.financeiro_fornecedor_centros f
   where f.documento = p_documento and not f.passa_pelo_compras and f.centro_custo_id is not null;
$$;
revoke all on function public.financeiro_rateio_do_fornecedor(text) from public, anon, authenticated;

-- A conta de nota que nasce depois já vem com o centro do fornecedor.
create or replace function public.financeiro_titulos_centro_do_fornecedor()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and new.rateio is null and new.credor_doc is not null then
    new.rateio := public.financeiro_rateio_do_fornecedor(new.credor_doc);
  end if;
  return new;
end;
$$;
revoke all on function public.financeiro_titulos_centro_do_fornecedor() from public, anon, authenticated;
drop trigger if exists financeiro_titulos_centro_do_fornecedor on public.financeiro_titulos;
create trigger financeiro_titulos_centro_do_fornecedor before insert on public.financeiro_titulos
  for each row execute function public.financeiro_titulos_centro_do_fornecedor();

-- ═══ A única porta de gravação ═══════════════════════════════════════════════════════════
create or replace function public.financeiro_centro_do_fornecedor_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_doc text := regexp_replace(coalesce(p ->> 'documento', ''), '\D', '', 'g');
  v_nome text := nullif(btrim(coalesce(p ->> 'fornecedor_nome', '')), '');
  v_centro uuid := nullif(p ->> 'centro_custo_id', '')::uuid;
  v_passa boolean;
  v_visto text := nullif(p ->> 'atualizado_em', '');
  a public.financeiro_fornecedor_centros;
  v_ator uuid; v_autor text; v_texto text; v_centro_nome text;
  v_agora timestamptz := clock_timestamp();
  v_rateio jsonb;
  v_mudadas int := 0; v_fechadas int := 0;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Só o Financeiro (com "Ver valores") marca o centro de custo do fornecedor.' using errcode = 'CF001';
  end if;
  if v_doc !~ '^([0-9]{11}|[0-9]{14})$' then raise exception 'Este fornecedor não tem CNPJ ou CPF válido na nota.' using errcode = 'CF002'; end if;
  if jsonb_typeof(p -> 'passa_pelo_compras') is distinct from 'boolean' then raise exception 'Diga se as compras deste fornecedor passam pelo Compras.' using errcode = 'CF003'; end if;
  v_passa := (p ->> 'passa_pelo_compras')::boolean;
  if not v_passa and v_centro is null and coalesce(p ->> 'remover', '') <> 'true' then
    raise exception 'Escolha o centro de custo (ou marque que as compras passam pelo Compras).' using errcode = 'CF004';
  end if;
  if v_centro is not null then
    select c.codigo || ' ' || c.nome into v_centro_nome from public.centros_custo c where c.id = v_centro and c.ativo is not false;
    if v_centro_nome is null then raise exception 'O centro de custo escolhido não existe ou está desativado.' using errcode = 'CF005'; end if;
  end if;

  perform pg_advisory_xact_lock(hashtext('financeiro_fornecedor_centros:' || v_doc));
  select * into a from public.financeiro_fornecedor_centros f where f.documento = v_doc for update;
  if found then
    if v_visto is null or a.atualizado_em <> v_visto::timestamptz then raise exception 'Outra pessoa mudou a marca deste fornecedor: feche e leia de novo.' using errcode = 'CF006'; end if;
  elsif v_visto is not null then
    raise exception 'Outra pessoa mudou a marca deste fornecedor: feche e leia de novo.' using errcode = 'CF006';
  end if;

  select u.id, u.nome into v_ator, v_autor from public.auth_usuarios u where u.auth_id = (select public.uid_efetivo()) limit 1;
  v_texto := case when v_passa then 'Compras passam pelo Compras (não soma pela nota)'
                  when v_centro is null then 'Marca retirada'
                  else 'Centro ' || v_centro_nome || ' (soma pela nota)' end || '.';
  insert into public.financeiro_fornecedor_centros as f (documento, fornecedor_nome, centro_custo_id, passa_pelo_compras, atualizado_em, atualizado_por_id, atualizado_por_nome, historico)
  values (v_doc, v_nome, v_centro, v_passa, v_agora, v_ator, v_autor,
          jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_autor, 'por_id', v_ator, 'texto', v_texto)))
  on conflict (documento) do update
     set fornecedor_nome = coalesce(excluded.fornecedor_nome, f.fornecedor_nome), centro_custo_id = excluded.centro_custo_id, passa_pelo_compras = excluded.passa_pelo_compras,
         atualizado_em = excluded.atualizado_em, atualizado_por_id = excluded.atualizado_por_id, atualizado_por_nome = excluded.atualizado_por_nome,
         historico = f.historico || excluded.historico;

  -- aplica nas contas de nota do fornecedor dos meses abertos (o mês fechado fica como estava)
  v_rateio := public.financeiro_rateio_do_fornecedor(v_doc);
  select count(*) filter (where public.centro_custo_mes_fechado(coalesce(t.competencia, t.emissao_dia, t.vencimento)) and t.rateio is distinct from v_rateio)
    into v_fechadas
    from public.financeiro_titulos t
   where t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and t.credor_doc = v_doc and t.situacao <> 'cancelado';
  update public.financeiro_titulos t set rateio = v_rateio, atualizado_em = v_agora
   where t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and t.credor_doc = v_doc and t.rateio is distinct from v_rateio
     and not public.centro_custo_mes_fechado(coalesce(t.competencia, t.emissao_dia, t.vencimento));
  get diagnostics v_mudadas = row_count;
  return jsonb_build_object('ok', true, 'contas_mudadas', v_mudadas, 'contas_de_mes_fechado', v_fechadas);
end;
$$;
revoke all on function public.financeiro_centro_do_fornecedor_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_centro_do_fornecedor_gravar(jsonb) to authenticated;

-- ═══ A leitura das marcas e dos fornecedores das notas ════════════════════════════════════
create or replace function public.financeiro_fornecedores_das_notas()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão para ver os centros por fornecedor.' using errcode = 'CF001';
  end if;
  return jsonb_build_object(
    'fornecedores', coalesce((
      select jsonb_agg(jsonb_build_object('documento', g.doc, 'nome', g.nome, 'contas', g.contas, 'total', g.total, 'com_pedido', g.com_pedido,
               'centro_custo_id', f.centro_custo_id, 'passa_pelo_compras', f.passa_pelo_compras, 'atualizado_em', f.atualizado_em, 'atualizado_por_nome', f.atualizado_por_nome)
             order by g.total desc, g.nome)
        from (select t.credor_doc as doc, max(t.credor_nome) as nome, count(*) as contas, sum(t.valor) as total,
                     count(*) filter (where exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null)) as com_pedido
                from public.financeiro_titulos t
               where t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and t.situacao <> 'cancelado' and t.credor_doc is not null
               group by t.credor_doc) g
        left join public.financeiro_fornecedor_centros f on f.documento = g.doc), '[]'::jsonb),
    'centros', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'codigo', c.codigo, 'nome', c.nome) order by c.codigo)
                           from public.centros_custo c where c.ativo is not false), '[]'::jsonb));
end;
$$;
revoke all on function public.financeiro_fornecedores_das_notas() from public, anon;
grant execute on function public.financeiro_fornecedores_das_notas() to authenticated;

-- ═══ O painel dos centros passa a somar também a conta de nota com centro ════════════════
create or replace function public.centro_custo_contas_a_pagar()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_valores boolean := (select public.pode_ver_valores());
begin
  if not (select public.tem_alguma_aba(array['financeiro', 'relatorios', 'compras'])) then
    raise exception 'Sem permissão para ver os centros de custo.' using errcode = 'CP001';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('titulo_id', t.id, 'numero', t.numero, 'descricao', t.descricao, 'credor', t.credor_nome, 'empresa', t.empresa,
             'centro_custo_id', pt.centro_custo_id, 'percentual', pt.percentual,
             'competencia', coalesce(t.competencia, t.emissao_dia, t.vencimento), 'vencimento', t.vencimento,
             'valor', case when v_valores then pt.valor end, 'valor_a_confirmar', t.valor_a_confirmar, 'origem', t.origem, 'categoria_id', t.categoria_id,
             'situacao', t.situacao, 'nota_numero', t.nota_numero) order by t.vencimento, t.numero)
      from public.financeiro_titulos t
     cross join lateral public.financeiro_rateio_partes(t.rateio, case when t.situacao = 'pago' then coalesce(t.valor_pago, t.valor) else t.valor end) pt
     where (t.origem in ('avulso', 'conta_fixa') and t.situacao = 'aberto')
        or (t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and t.situacao in ('aberto', 'pago') and t.rateio is not null
            and not exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null))), '[]'::jsonb);
end;
$$;
revoke all on function public.centro_custo_contas_a_pagar() from public, anon;
grant execute on function public.centro_custo_contas_a_pagar() to authenticated;

-- ═══ O aviso de saldo do centro conta a mesma coisa ══════════════════════════════════════
-- Remendo por âncora conferida: só troca o filtro das contas a pagar; não recria a função inteira.
do $remendo$
declare
  v_def text := pg_get_functiondef('public.centro_aviso_saldo(uuid,integer,integer)'::regprocedure);
  v_a1 text := 'select extract(month from t.competencia)::int, 0, pt.valor';
  v_a2 text := 'cross join lateral public.financeiro_rateio_partes(t.rateio, t.valor) pt';
  v_a3 text := 'where t.origem in (''avulso'', ''conta_fixa'') and t.situacao = ''aberto''';
  v_a4 text := 'and extract(year from t.competencia) = v_ano';
  v_a text;
begin
  if position('financeiro_fornecedor' in v_def) > 0 or position('compras_entregas_notas' in v_def) > 0 then return; end if;
  foreach v_a in array array[v_a1, v_a2, v_a3, v_a4] loop
    if (length(v_def) - length(replace(v_def, v_a, ''))) / length(v_a) <> 1 then raise exception 'centro_aviso_saldo mudou: âncora "%" não aparece uma vez.', v_a; end if;
  end loop;
  v_def := replace(v_def, v_a1, 'select extract(month from coalesce(t.competencia, t.emissao_dia, t.vencimento))::int, 0, pt.valor');
  v_def := replace(v_def, v_a2, 'cross join lateral public.financeiro_rateio_partes(t.rateio, case when t.situacao = ''pago'' then coalesce(t.valor_pago, t.valor) else t.valor end) pt');
  v_def := replace(v_def, v_a3, 'where ((t.origem in (''avulso'', ''conta_fixa'') and t.situacao = ''aberto'')
          or (t.origem in (''nota_parcela'', ''nota_sem_parcela'', ''nota_dividida'') and t.situacao in (''aberto'', ''pago'') and t.rateio is not null
              and not exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null)))');
  v_def := replace(v_def, v_a4, 'and extract(year from coalesce(t.competencia, t.emissao_dia, t.vencimento)) = v_ano');
  execute v_def;
end $remendo$;
