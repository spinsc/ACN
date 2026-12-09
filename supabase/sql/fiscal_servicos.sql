-- Nota de serviço TOMADO (NFS-e) na entrada de documentos (08/12/2026, pedido do Matheus: "o que o sistema ainda não guarda... vamos desenvolver e já guardar").
-- Decisão dele no mesmo dia: quem vê as notas de serviço é o FISCAL e o FINANCEIRO (muitas são de pessoas que prestam serviço como MEI: o nome e quanto recebem). O Compras não vê.
--  * fiscal_servicos           cabeçalho, sem dinheiro. Chave nacional de 50 dígitos.
--  * fiscal_servicos_valores   dinheiro, retenções e os textos livres (a descrição costuma trazer valores): só quem vê valores.
--  * fiscal_servicos_arquivos  o XML (e o do cancelamento) em texto e o PDF no bucket privado, pasta notas-servico/: só quem vê valores, também no armazenamento.
--  * fiscal_servico_guardar    a única porta de gravação. A empresa é o CNPJ do TOMADOR; nota em que o tomador não é nosso é recusada.
--                              Registro lido do PDF é completado quando o XML chega; nota cancelada nunca volta a valer; nada é apagado.
--  * fiscal_servico_pdf_anexar liga PDFs a notas já guardadas.
-- Custo do banco: três tabelas novas e uma política restritiva na pasta nova do armazenamento. Para desfazer: fiscal_servicos_reverter.sql.

set local lock_timeout = '3s';

create table if not exists public.fiscal_servicos (
  chave text primary key check (chave ~ '^[0-9]{50}$'),
  numero bigint not null,
  emissao_dia date,
  competencia date,
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  prestador_doc text not null check (prestador_doc ~ '^([0-9]{11}|[0-9]{14})$'),
  prestador_nome text not null,
  prestador_municipio text,
  codigo_servico text,
  local_prestacao text,
  simples text,
  iss_retido boolean,
  cancelada boolean not null default false,
  cancelada_em timestamptz,
  so_pdf boolean not null default false,       -- lida do PDF, o XML ainda não veio
  regras text[] not null default '{}',
  arquivo text,
  guardada_em timestamptz not null default now(),
  guardada_por_id uuid
);
create index if not exists fiscal_servicos_emissao_idx on public.fiscal_servicos (emissao_dia desc);

create table if not exists public.fiscal_servicos_valores (
  chave text primary key references public.fiscal_servicos(chave) on delete cascade,
  valor_servico numeric(14,2), desconto numeric(14,2),
  ret_iss numeric(14,2), ret_irrf numeric(14,2), ret_inss numeric(14,2), ret_sociais numeric(14,2),
  total_retencoes numeric(14,2), valor_liquido numeric(14,2),
  descricao text, informacoes text
);

create table if not exists public.fiscal_servicos_arquivos (
  id uuid primary key default gen_random_uuid(),
  chave text not null references public.fiscal_servicos(chave) on delete cascade,
  tipo text not null check (tipo in ('xml', 'evento', 'pdf')),
  hash text not null check (btrim(hash) <> ''),
  nome text,
  arquivo text check (arquivo like 'privado:notas-servico/%'),
  xml text,
  tamanho integer,
  anexado_em timestamptz not null default now(),
  anexado_por_id uuid,
  constraint fiscal_servicos_arquivos_um_por_conteudo unique (chave, hash),
  constraint fiscal_servicos_arquivos_conteudo check ((tipo = 'pdf' and arquivo is not null) or (tipo <> 'pdf' and xml is not null))
);

-- ── Quem lê e quem grava. Ninguém apaga. ──
do $$
declare
  t text;
  abas constant text := $q$(select public.tem_alguma_aba(array['fiscal','financeiro']))$q$;
  vv constant text := $q$(select public.pode_ver_valores())$q$;
  quem_le text;
begin
  foreach t in array array['fiscal_servicos', 'fiscal_servicos_valores', 'fiscal_servicos_arquivos'] loop
    quem_le := case when t = 'fiscal_servicos' then abas else abas || ' and ' || vv end;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('revoke delete, truncate, references, trigger on public.%I from authenticated', t);
    execute format('drop policy if exists etapa17_le on public.%I', t);
    execute format('drop policy if exists etapa17_grava_i on public.%I', t);
    execute format('drop policy if exists etapa17_grava_u on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using (%s)', t, quem_le);
    execute format('create policy etapa17_grava_i on public.%I for insert to authenticated with check (%s)', t, abas || ' and ' || vv);
    execute format('create policy etapa17_grava_u on public.%I for update to authenticated using (%s) with check (%s)', t, abas || ' and ' || vv, abas || ' and ' || vv);
  end loop;
end $$;

drop policy if exists "acn-privado notas servico leitura" on storage.objects;
create policy "acn-privado notas servico leitura" on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'acn-privado' or name not like 'notas-servico/%'
         or ((select public.tem_alguma_aba(array['fiscal','financeiro'])) and (select public.pode_ver_valores())));
drop policy if exists "acn-privado notas servico envio" on storage.objects;
create policy "acn-privado notas servico envio" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'acn-privado' or name not like 'notas-servico/%'
              or ((select public.tem_alguma_aba(array['fiscal','financeiro'])) and (select public.pode_ver_valores())));

-- ── A porta de gravação ──
create or replace function public.fiscal_servico_guardar(p_notas jsonb default '[]'::jsonb, p_eventos jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  e jsonb; v jsonb;
  v_ator uuid; v_chave text; v_empresa text; v_toma text; v_prest text; v_nome text; v_numero bigint; v_xml boolean; v_canc boolean;
  v_achou boolean; v_so_pdf boolean; v_ja_canc boolean; v_n int;
  novas int := 0; completadas int := 0; canceladas int := 0; repetidas int := 0; ev_aplicados int := 0; ev_repetidos int := 0; ev_sem_nota int := 0;
  recusadas jsonb := '[]'::jsonb;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro'])) then
    raise exception 'Sem permissão: só quem tem a aba Fiscal ou Financeiro guarda notas de serviço.' using errcode = '42501';
  end if;
  if not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: quem não vê valores não guarda notas de serviço (o documento traz os valores).' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();

  for e in select * from jsonb_array_elements(coalesce(p_notas, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    v_toma := regexp_replace(coalesce(e->>'tomador_doc', ''), '\D', '', 'g');
    v_prest := regexp_replace(coalesce(e->>'prestador_doc', ''), '\D', '', 'g');
    v_nome := nullif(btrim(e->>'prestador_nome'), '');
    v_numero := nullif(regexp_replace(coalesce(e->>'numero', ''), '\D', '', 'g'), '')::bigint;
    v_xml := coalesce(e->>'origem', '') = 'xml';
    v_canc := coalesce((e->>'cancelada')::boolean, false);
    if v_chave is null or v_chave !~ '^[0-9]{50}$' then
      recusadas := recusadas || jsonb_build_object('chave', coalesce(v_chave, ''), 'motivo', 'chave'); continue;
    end if;
    if v_numero is null or v_nome is null or v_prest !~ '^([0-9]{11}|[0-9]{14})$' then
      recusadas := recusadas || jsonb_build_object('chave', v_chave, 'motivo', 'incompleta'); continue;
    end if;
    v_empresa := null;
    select codigo into v_empresa from public.fiscal_emitentes where coalesce(ativo, true) and v_toma <> '' and regexp_replace(coalesce(cnpj, ''), '\D', '', 'g') = v_toma limit 1;
    if v_empresa is null then
      recusadas := recusadas || jsonb_build_object('chave', v_chave, 'motivo', 'nao_e_nosso'); continue;
    end if;

    v_achou := false; v_so_pdf := false; v_ja_canc := false;
    select true, so_pdf, cancelada into v_achou, v_so_pdf, v_ja_canc from public.fiscal_servicos where chave = v_chave;
    v := coalesce(e->'valores', '{}'::jsonb);

    if not coalesce(v_achou, false) then
      insert into public.fiscal_servicos (chave, numero, emissao_dia, competencia, empresa, prestador_doc, prestador_nome, prestador_municipio, codigo_servico, local_prestacao, simples, iss_retido,
        cancelada, cancelada_em, so_pdf, regras, arquivo, guardada_por_id)
      values (v_chave, v_numero, nullif(e->>'emissao_dia', '')::date, nullif(e->>'competencia', '')::date, v_empresa, v_prest, v_nome, e->>'prestador_municipio', e->>'codigo_servico', e->>'local_prestacao',
        e->>'simples', nullif(e->>'iss_retido', '')::boolean, v_canc, case when v_canc then now() end, not v_xml, coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), e->>'arquivo', v_ator);
      insert into public.fiscal_servicos_valores (chave, valor_servico, desconto, ret_iss, ret_irrf, ret_inss, ret_sociais, total_retencoes, valor_liquido, descricao, informacoes)
      values (v_chave, nullif(v->>'valor_servico', '')::numeric, nullif(v->>'desconto', '')::numeric, nullif(v->>'ret_iss', '')::numeric, nullif(v->>'ret_irrf', '')::numeric, nullif(v->>'ret_inss', '')::numeric,
        nullif(v->>'ret_sociais', '')::numeric, nullif(v->>'total_retencoes', '')::numeric, nullif(v->>'valor_liquido', '')::numeric, v->>'descricao', v->>'informacoes');
      novas := novas + 1;
    elsif v_so_pdf and v_xml then
      -- o XML manda: completa o que veio do PDF, sem apagar o cancelamento nem os arquivos
      update public.fiscal_servicos set numero = v_numero, emissao_dia = nullif(e->>'emissao_dia', '')::date, competencia = nullif(e->>'competencia', '')::date, empresa = v_empresa, prestador_doc = v_prest,
        prestador_nome = v_nome, prestador_municipio = e->>'prestador_municipio', codigo_servico = e->>'codigo_servico', local_prestacao = e->>'local_prestacao', simples = e->>'simples',
        iss_retido = nullif(e->>'iss_retido', '')::boolean, cancelada = cancelada or v_canc, cancelada_em = coalesce(cancelada_em, case when v_canc then now() end), so_pdf = false,
        regras = coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), arquivo = e->>'arquivo', guardada_em = now(), guardada_por_id = v_ator
        where chave = v_chave;
      update public.fiscal_servicos_valores set valor_servico = nullif(v->>'valor_servico', '')::numeric, desconto = nullif(v->>'desconto', '')::numeric, ret_iss = nullif(v->>'ret_iss', '')::numeric,
        ret_irrf = nullif(v->>'ret_irrf', '')::numeric, ret_inss = nullif(v->>'ret_inss', '')::numeric, ret_sociais = nullif(v->>'ret_sociais', '')::numeric,
        total_retencoes = nullif(v->>'total_retencoes', '')::numeric, valor_liquido = nullif(v->>'valor_liquido', '')::numeric, descricao = v->>'descricao', informacoes = v->>'informacoes'
        where chave = v_chave;
      completadas := completadas + 1;
    elsif v_canc and not v_ja_canc then
      update public.fiscal_servicos set cancelada = true, cancelada_em = now() where chave = v_chave;
      canceladas := canceladas + 1;
    else
      repetidas := repetidas + 1;
    end if;

    if v_xml and nullif(e->>'xml', '') is not null then
      insert into public.fiscal_servicos_arquivos (chave, tipo, hash, nome, xml, tamanho, anexado_por_id)
      values (v_chave, 'xml', md5(e->>'xml'), e->>'arquivo', e->>'xml', length(e->>'xml'), v_ator)
      on conflict (chave, hash) do nothing;
    end if;
  end loop;

  for e in select * from jsonb_array_elements(coalesce(p_eventos, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    v_achou := false; v_ja_canc := false;
    select true, cancelada into v_achou, v_ja_canc from public.fiscal_servicos where chave = v_chave;
    if not coalesce(v_achou, false) or nullif(e->>'xml', '') is null then ev_sem_nota := ev_sem_nota + 1; continue; end if;
    insert into public.fiscal_servicos_arquivos (chave, tipo, hash, nome, xml, tamanho, anexado_por_id)
    values (v_chave, 'evento', md5(e->>'xml'), e->>'arquivo', e->>'xml', length(e->>'xml'), v_ator)
    on conflict (chave, hash) do nothing;
    get diagnostics v_n = row_count;
    if v_ja_canc and v_n = 0 then ev_repetidos := ev_repetidos + 1; continue; end if;
    update public.fiscal_servicos set cancelada = true, cancelada_em = coalesce(cancelada_em, now()) where chave = v_chave;
    ev_aplicados := ev_aplicados + 1;
  end loop;

  return jsonb_build_object('novas', novas, 'completadas', completadas, 'canceladas', canceladas, 'repetidas', repetidas, 'recusadas', recusadas,
    'eventos_aplicados', ev_aplicados, 'eventos_repetidos', ev_repetidos, 'eventos_sem_nota', ev_sem_nota);
end;
$$;
revoke all on function public.fiscal_servico_guardar(jsonb, jsonb) from public, anon;
grant execute on function public.fiscal_servico_guardar(jsonb, jsonb) to authenticated;

create or replace function public.fiscal_servico_pdf_anexar(p jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  e jsonb; v_ator uuid; v_n int; v_chave text;
  anexados int := 0; repetidos int := 0; sem_documento jsonb := '[]'::jsonb;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro'])) or not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: anexa PDF de nota de serviço quem tem a aba Fiscal ou Financeiro e vê valores.' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();
  for e in select * from jsonb_array_elements(coalesce(p, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    if not exists (select 1 from public.fiscal_servicos where chave = v_chave) then sem_documento := sem_documento || to_jsonb(coalesce(v_chave, '')); continue; end if;
    insert into public.fiscal_servicos_arquivos (chave, tipo, hash, nome, arquivo, tamanho, anexado_por_id)
    values (v_chave, 'pdf', e->>'hash', coalesce(nullif(btrim(e->>'nome'), ''), 'documento.pdf'), e->>'arquivo', nullif(e->>'tamanho', '')::int, v_ator)
    on conflict (chave, hash) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 0 then repetidos := repetidos + 1; else anexados := anexados + 1; end if;
  end loop;
  return jsonb_build_object('anexados', anexados, 'repetidos', repetidos, 'sem_documento', sem_documento);
end;
$$;
revoke all on function public.fiscal_servico_pdf_anexar(jsonb) from public, anon;
grant execute on function public.fiscal_servico_pdf_anexar(jsonb) to authenticated;
