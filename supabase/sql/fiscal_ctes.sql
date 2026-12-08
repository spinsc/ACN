-- Conhecimento de frete (CT-e) na entrada de documentos (08/12/2026, pedido do Matheus: "o que o sistema ainda não guarda... vamos desenvolver e já guardar").
-- Mesmo molde da nota de entrada: cabeçalho sem dinheiro, dinheiro em tabela-irmã (só quem vê valores), XML na tabela de arquivos e uma única função que grava.
-- Nada existente muda, a não ser a lista de tipos aceitos na tabela de arquivos (ganha 'cte' e 'cte_evento').

create table if not exists public.fiscal_ctes (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique check (chave ~ '^[0-9]{44}$'),
  emitente_cnpj text not null,                 -- a transportadora
  emitente_nome text,
  emitente_uf text,
  modelo text,                                 -- 57 = CT-e, 67 = CT-e OS
  serie integer,
  numero bigint not null,
  emissao_dia date,
  tp_cte text,                                 -- 0 normal, 1 complemento, 3 substituto
  natureza text,
  cfop text,
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  pago_por_nos boolean not null default false, -- o tomador (quem paga o frete) é uma das nossas empresas
  tomador_doc text, tomador_nome text, tomador_papel text,
  remetente_doc text, remetente_nome text,
  destinatario_doc text, destinatario_nome text,
  origem text, destino text,
  nfe_chaves text[] not null default '{}',     -- as notas que este frete transportou
  autorizada boolean,
  cstat text,
  bloqueios integer not null default 0,
  alertas integer not null default 0,
  regras text[] not null default '{}',
  arquivo text,
  observacao text,
  importado_em timestamptz not null default now(),
  importado_por_id uuid
);
create index if not exists fiscal_ctes_emissao_idx on public.fiscal_ctes (emissao_dia desc);

create table if not exists public.fiscal_ctes_valores (
  chave text primary key references public.fiscal_ctes(chave) on delete cascade,
  valor_prestacao numeric(14,2), valor_receber numeric(14,2), valor_icms numeric(14,2), valor_carga numeric(15,2)
);

create table if not exists public.fiscal_ctes_eventos (
  id uuid primary key default gen_random_uuid(),
  chave text not null references public.fiscal_ctes(chave) on delete cascade,
  tp_evento text not null,
  sequencia integer not null default 1,
  data_dia date, texto text, cstat text, arquivo text,
  importado_em timestamptz not null default now(),
  importado_por_id uuid,
  unique (chave, tp_evento, sequencia)
);

alter table public.fiscal_entradas_arquivos drop constraint if exists fiscal_entradas_arquivos_tipo_check;
alter table public.fiscal_entradas_arquivos add constraint fiscal_entradas_arquivos_tipo_check check (tipo in ('nota', 'evento', 'cte', 'cte_evento'));

-- ── Quem lê e quem grava (as mesmas regras da nota de entrada) ──
do $$
declare
  t text;
  le_abas text := $q$(select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica']))$q$;
  grava_abas text := $q$(select public.tem_alguma_aba(array['fiscal','financeiro','compras']))$q$;
  vv text := $q$(select public.pode_ver_valores())$q$;
  quem_le text; quem_grava text;
begin
  foreach t in array array['fiscal_ctes', 'fiscal_ctes_valores', 'fiscal_ctes_eventos'] loop
    quem_le := le_abas; quem_grava := grava_abas;
    if t = 'fiscal_ctes_valores' then quem_le := le_abas || ' and ' || vv; quem_grava := grava_abas || ' and ' || vv; end if;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('drop policy if exists etapa17_le on public.%I', t);
    execute format('drop policy if exists etapa17_grava_i on public.%I', t);
    execute format('drop policy if exists etapa17_grava_u on public.%I', t);
    execute format('drop policy if exists etapa17_grava_d on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using (%s)', t, quem_le);
    execute format('create policy etapa17_grava_i on public.%I for insert to authenticated with check (%s)', t, quem_grava);
    execute format('create policy etapa17_grava_u on public.%I for update to authenticated using (%s) with check (%s)', t, quem_grava, quem_grava);
    execute format('create policy etapa17_grava_d on public.%I for delete to authenticated using (%s)', t, quem_grava);
  end loop;
end $$;

-- ── A porta de gravação ──
-- A empresa vem dos CNPJ do próprio documento: o tomador (quem paga) se for nosso; senão o nosso CNPJ que aparecer como remetente, destinatário, expedidor ou recebedor.
-- Documento em que nenhum CNPJ nosso aparece é recusado. O que já está guardado não é regravado (salvo o que estava sem protocolo e agora vem com ele).
create or replace function public.fiscal_cte_guardar(p_ctes jsonb default '[]'::jsonb, p_eventos jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  e jsonb; v jsonb;
  v_ator uuid; v_empresa text; v_paga boolean; v_aut boolean; v_achou boolean; v_n int; v_chave text;
  novos int := 0; atualizados int := 0; repetidos int := 0;
  ev_novos int := 0; ev_repetidos int := 0; ev_sem_cte int := 0;
  recusados jsonb := '[]'::jsonb;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) then
    raise exception 'Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras guarda conhecimentos de frete.' using errcode = '42501';
  end if;
  if not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: quem não vê valores não guarda fretes (o XML traz os valores).' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();

  for e in select * from jsonb_array_elements(coalesce(p_ctes, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    if v_chave is null or v_chave !~ '^[0-9]{44}$' then
      recusados := recusados || jsonb_build_object('chave', coalesce(v_chave, ''), 'motivo', 'chave');
      continue;
    end if;
    v_empresa := null; v_paga := false;
    select codigo into v_empresa from public.fiscal_emitentes
      where coalesce(ativo, true) and nullif(regexp_replace(coalesce(cnpj, ''), '\D', '', 'g'), '') = regexp_replace(coalesce(e->>'tomador_doc', ''), '\D', '', 'g') limit 1;
    if v_empresa is not null then v_paga := true;
    else
      select codigo into v_empresa from public.fiscal_emitentes f
        where coalesce(f.ativo, true) and nullif(regexp_replace(coalesce(f.cnpj, ''), '\D', '', 'g'), '') in (
          select regexp_replace(x, '\D', '', 'g') from jsonb_array_elements_text(coalesce(e->'partes', '[]'::jsonb)) x) order by f.codigo limit 1;
    end if;
    if v_empresa is null then
      recusados := recusados || jsonb_build_object('chave', v_chave, 'motivo', 'nao_e_nosso');
      continue;
    end if;

    v_achou := false; v_aut := null;
    select autorizada, true into v_aut, v_achou from public.fiscal_ctes where chave = v_chave;
    if coalesce(v_achou, false) and not (v_aut is null and (e->>'autorizada') is not null) then repetidos := repetidos + 1; continue; end if;
    if coalesce(v_achou, false) then
      update public.fiscal_ctes set autorizada = nullif(e->>'autorizada', '')::boolean, cstat = e->>'cstat', bloqueios = coalesce((e->>'bloqueios')::int, 0), alertas = coalesce((e->>'alertas')::int, 0),
        regras = coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), arquivo = e->>'arquivo', importado_em = now(), importado_por_id = v_ator
        where chave = v_chave;
      atualizados := atualizados + 1;
    else
      insert into public.fiscal_ctes (chave, emitente_cnpj, emitente_nome, emitente_uf, modelo, serie, numero, emissao_dia, tp_cte, natureza, cfop, empresa, pago_por_nos,
        tomador_doc, tomador_nome, tomador_papel, remetente_doc, remetente_nome, destinatario_doc, destinatario_nome, origem, destino, nfe_chaves, autorizada, cstat,
        bloqueios, alertas, regras, arquivo, observacao, importado_por_id)
      values (v_chave, regexp_replace(coalesce(e->>'emitente_cnpj', ''), '\D', '', 'g'), e->>'emitente_nome', e->>'emitente_uf', e->>'modelo', nullif(e->>'serie', '')::int, (e->>'numero')::bigint,
        nullif(e->>'emissao_dia', '')::date, e->>'tp_cte', e->>'natureza', e->>'cfop', v_empresa, v_paga,
        e->>'tomador_doc', e->>'tomador_nome', e->>'tomador_papel', e->>'remetente_doc', e->>'remetente_nome', e->>'destinatario_doc', e->>'destinatario_nome', e->>'origem', e->>'destino',
        coalesce(array(select jsonb_array_elements_text(e->'nfe_chaves')), '{}'), nullif(e->>'autorizada', '')::boolean, e->>'cstat',
        coalesce((e->>'bloqueios')::int, 0), coalesce((e->>'alertas')::int, 0), coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), e->>'arquivo', e->>'observacao', v_ator);
      novos := novos + 1;
      v := coalesce(e->'valores', '{}'::jsonb);
      insert into public.fiscal_ctes_valores (chave, valor_prestacao, valor_receber, valor_icms, valor_carga)
      values (v_chave, nullif(v->>'valor_prestacao', '')::numeric, nullif(v->>'valor_receber', '')::numeric, nullif(v->>'valor_icms', '')::numeric, nullif(v->>'valor_carga', '')::numeric);
    end if;
    insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho) values (v_chave, 'cte', e->>'xml', length(e->>'xml'))
      on conflict (ref) do update set xml = excluded.xml, tamanho = excluded.tamanho, guardado_em = now();
  end loop;

  for e in select * from jsonb_array_elements(coalesce(p_eventos, '[]'::jsonb)) loop
    if not exists (select 1 from public.fiscal_ctes where chave = e->>'chave') then ev_sem_cte := ev_sem_cte + 1; continue; end if;
    insert into public.fiscal_ctes_eventos (chave, tp_evento, sequencia, data_dia, texto, cstat, arquivo, importado_por_id)
    values (e->>'chave', e->>'tp_evento', coalesce(nullif(e->>'sequencia', '')::int, 1), nullif(e->>'data_dia', '')::date, e->>'texto', e->>'cstat', e->>'arquivo', v_ator)
    on conflict (chave, tp_evento, sequencia) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 0 then ev_repetidos := ev_repetidos + 1; continue; end if;
    ev_novos := ev_novos + 1;
    insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho)
    values ('ev:' || (e->>'chave') || ':' || (e->>'tp_evento') || ':' || coalesce(nullif(e->>'sequencia', ''), '1'), 'cte_evento', e->>'xml', length(e->>'xml'))
    on conflict (ref) do nothing;
  end loop;

  return jsonb_build_object('novos', novos, 'atualizados', atualizados, 'repetidos', repetidos, 'recusados', recusados,
    'eventos_novos', ev_novos, 'eventos_repetidos', ev_repetidos, 'eventos_sem_cte', ev_sem_cte);
end;
$$;
revoke all on function public.fiscal_cte_guardar(jsonb, jsonb) from public, anon;
grant execute on function public.fiscal_cte_guardar(jsonb, jsonb) to authenticated;
