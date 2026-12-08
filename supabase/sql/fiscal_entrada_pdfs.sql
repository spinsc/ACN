-- PDF dos documentos que chegam, e o documento que só veio em PDF (08/12/2026, pedido do Matheus: "o que tiver o pdf e xml, lança os dois e guarda das duas forma, caso contrario, lança e guarda o que tem").
--  * fiscal_entradas_pdfs           um PDF por documento (chave) e por conteúdo (hash): o mesmo arquivo não entra duas vezes; um arquivo com dois documentos entra nos dois.
--                                   O arquivo mora no bucket privado, pasta notas-entrada/ (o PDF traz os valores: só quem vê valores lê, também no armazenamento).
--  * so_pdf (em fiscal_entradas e fiscal_ctes)  documento registrado sem o XML, com o que a chave diz mais a data e o valor que a pessoa confere.
--  * fiscal_entrada_pdf_anexar(p)   liga PDFs a documentos JÁ guardados (a empresa vem do documento, ninguém digita).
--  * fiscal_entrada_so_pdf(p)       registra o documento que só tem PDF.
--  * quando o XML chega depois, ele SUBSTITUI o registro só-PDF (mudança de uma linha nas duas funções de guardar); o PDF continua ligado, porque é pela chave.
-- Custo do banco: tabela nova e coluna nova em tabelas pequenas, sem gatilho nem índice em tabela de muitas telas. Para desfazer: fiscal_entrada_pdfs_reverter.sql.

set local lock_timeout = '3s';

alter table public.fiscal_entradas add column if not exists so_pdf boolean not null default false;
alter table public.fiscal_ctes add column if not exists so_pdf boolean not null default false;

create table if not exists public.fiscal_entradas_pdfs (
  id uuid primary key default gen_random_uuid(),
  chave text not null check (chave ~ '^[0-9]{44}$'),
  tipo text not null check (tipo in ('nota', 'frete')),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  arquivo text not null check (arquivo like 'privado:notas-entrada/%'),
  nome text not null,
  hash text not null check (btrim(hash) <> ''),
  tamanho integer,
  anexado_em timestamptz not null default now(),
  anexado_por_id uuid,
  constraint fiscal_entradas_pdfs_um_por_arquivo unique (chave, hash)
);

alter table public.fiscal_entradas_pdfs enable row level security;
revoke all on public.fiscal_entradas_pdfs from anon, public;
revoke update, delete, truncate, references, trigger on public.fiscal_entradas_pdfs from authenticated;
drop policy if exists etapa17_le on public.fiscal_entradas_pdfs;
create policy etapa17_le on public.fiscal_entradas_pdfs for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica'])) and (select public.pode_ver_valores()));
drop policy if exists etapa17_grava_i on public.fiscal_entradas_pdfs;
create policy etapa17_grava_i on public.fiscal_entradas_pdfs for insert to authenticated
  with check ((select public.tem_alguma_aba(array['fiscal','financeiro','compras'])) and (select public.pode_ver_valores()));

-- a pasta no bucket privado: restritiva, soma-se às políticas que já existem
drop policy if exists "acn-privado notas entrada leitura" on storage.objects;
create policy "acn-privado notas entrada leitura" on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'acn-privado' or name not like 'notas-entrada/%'
         or ((select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica'])) and (select public.pode_ver_valores())));
drop policy if exists "acn-privado notas entrada envio" on storage.objects;
create policy "acn-privado notas entrada envio" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'acn-privado' or name not like 'notas-entrada/%'
              or ((select public.tem_alguma_aba(array['fiscal','financeiro','compras'])) and (select public.pode_ver_valores())));

-- ── Anexar ──
create or replace function public.fiscal_entrada_pdf_anexar(p jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  e jsonb; v_ator uuid; v_empresa text; v_tipo text; v_n int; v_chave text;
  anexados int := 0; repetidos int := 0; sem_documento jsonb := '[]'::jsonb;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) or not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: anexa PDF quem tem a aba Fiscal, Financeiro ou Compras e vê valores.' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();
  for e in select * from jsonb_array_elements(coalesce(p, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    v_empresa := null; v_tipo := null;
    select empresa, 'nota' into v_empresa, v_tipo from public.fiscal_entradas where chave = v_chave;
    if v_tipo is null then select empresa, 'frete' into v_empresa, v_tipo from public.fiscal_ctes where chave = v_chave; end if;
    if v_tipo is null then sem_documento := sem_documento || to_jsonb(coalesce(v_chave, '')); continue; end if;
    insert into public.fiscal_entradas_pdfs (chave, tipo, empresa, arquivo, nome, hash, tamanho, anexado_por_id)
    values (v_chave, v_tipo, v_empresa, e->>'arquivo', coalesce(nullif(btrim(e->>'nome'), ''), 'documento.pdf'), e->>'hash', nullif(e->>'tamanho', '')::int, v_ator)
    on conflict (chave, hash) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 0 then repetidos := repetidos + 1; else anexados := anexados + 1; end if;
  end loop;
  return jsonb_build_object('anexados', anexados, 'repetidos', repetidos, 'sem_documento', sem_documento);
end;
$$;
revoke all on function public.fiscal_entrada_pdf_anexar(jsonb) from public, anon;
grant execute on function public.fiscal_entrada_pdf_anexar(jsonb) to authenticated;

-- ── Registrar o que só veio em PDF ──
-- A chave já diz o fornecedor (CNPJ), o modelo, a série, o número e o mês; a pessoa confere nome, dia, valor, empresa e (no frete) quem paga.
create or replace function public.fiscal_entrada_so_pdf(p jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  v_chave text := p->>'chave';
  v_modelo text; v_tipo text; v_empresa text; v_cnpj text; v_dia date; v_valor numeric; v_nome text; v_emit text; v_ator uuid; v_paga boolean;
  v_forn uuid; v_forn_em timestamptz;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) or not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: registra documento quem tem a aba Fiscal, Financeiro ou Compras e vê valores.' using errcode = '42501';
  end if;
  if v_chave is null or v_chave !~ '^[0-9]{44}$' then raise exception 'LP001: a chave de acesso precisa ter 44 dígitos.'; end if;
  v_modelo := substr(v_chave, 21, 2);
  v_tipo := case when v_modelo = '55' then 'nota' when v_modelo in ('57', '67') then 'frete' end;
  if v_tipo is null then raise exception 'LP002: esta chave não é de nota fiscal nem de conhecimento de frete.'; end if;
  select codigo, regexp_replace(coalesce(cnpj, ''), '\D', '', 'g') into v_empresa, v_cnpj from public.fiscal_emitentes where codigo = p->>'empresa' and coalesce(ativo, true);
  if v_empresa is null or v_cnpj = '' then raise exception 'LP003: escolha a empresa (ACN ou DETECH).'; end if;
  v_nome := nullif(btrim(p->>'emitente_nome'), '');
  if v_nome is null then raise exception 'LP004: informe o nome de quem emitiu o documento.'; end if;
  v_dia := nullif(p->>'emissao_dia', '')::date;
  if v_dia is null then raise exception 'LP005: informe o dia de emissão.'; end if;
  if to_char(v_dia, 'YYMM') <> substr(v_chave, 3, 4) then raise exception 'LP006: a chave diz que o documento é de %/20%; o dia informado é de outro mês.', substr(v_chave, 5, 2), substr(v_chave, 3, 2); end if;
  if v_dia > (now() at time zone 'America/Sao_Paulo')::date then raise exception 'LP007: o dia de emissão não pode ser no futuro.'; end if;
  v_valor := nullif(p->>'valor', '')::numeric;
  if v_valor is null or v_valor <= 0 then raise exception 'LP008: informe o valor do documento.'; end if;
  if exists (select 1 from public.fiscal_entradas where chave = v_chave) or exists (select 1 from public.fiscal_ctes where chave = v_chave) then
    raise exception 'LP009: este documento já está guardado.';
  end if;
  v_emit := substr(v_chave, 7, 14);
  v_ator := public.usuario_atual_id();

  if v_tipo = 'nota' then
    select fornecedor_id, fornecedor_ligado_em into v_forn, v_forn_em from public.fiscal_entradas where emitente_cnpj = v_emit and fornecedor_id is not null limit 1;
    insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, destinatario_doc, empresa, alertas, regras, arquivo, importada_por_id, so_pdf, fornecedor_id, fornecedor_ligado_em)
    values (v_chave, v_emit, v_nome, v_modelo, substr(v_chave, 23, 3)::int, substr(v_chave, 26, 9)::bigint, v_dia, v_cnpj, v_empresa, 1, array['P01'], p->>'arquivo', v_ator, true, v_forn, v_forn_em);
    insert into public.fiscal_entradas_valores (chave, valor_nf) values (v_chave, v_valor);
  else
    if p->>'pago_por_nos' is null then raise exception 'LP010: diga se somos nós que pagamos este frete.'; end if;
    v_paga := (p->>'pago_por_nos')::boolean;
    insert into public.fiscal_ctes (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, empresa, pago_por_nos, tomador_doc, nfe_chaves, alertas, regras, arquivo, importado_por_id, so_pdf)
    values (v_chave, v_emit, v_nome, v_modelo, substr(v_chave, 23, 3)::int, substr(v_chave, 26, 9)::bigint, v_dia, v_empresa, v_paga, case when v_paga then v_cnpj end,
      coalesce(array(select x from jsonb_array_elements_text(coalesce(p->'nfe_chaves', '[]'::jsonb)) x where x ~ '^[0-9]{44}$'), '{}'), 1, array['P01'], p->>'arquivo', v_ator, true);
    insert into public.fiscal_ctes_valores (chave, valor_prestacao) values (v_chave, v_valor);
  end if;
  return jsonb_build_object('tipo', v_tipo, 'empresa', v_empresa);
end;
$$;
revoke all on function public.fiscal_entrada_so_pdf(jsonb) from public, anon;
grant execute on function public.fiscal_entrada_so_pdf(jsonb) to authenticated;

-- ── O XML que chega depois substitui o registro só-PDF ──
-- Muda só duas linhas de cada função de guardar, sobre o texto que está no banco (para não reescrever a função à mão e perder o que outra fatia mudou).
-- O evento de um documento só-PDF é contado como "documento não guardado": assim a troca pelo XML nunca apaga um cancelamento.
do $$
declare
  f record; d text; novo text;
begin
  for f in select * from (values
    ('public.fiscal_entrada_guardar(jsonb,jsonb)', 'public.fiscal_entradas', 'ev_sem_nota'),
    ('public.fiscal_cte_guardar(jsonb,jsonb)', 'public.fiscal_ctes', 'ev_sem_cte')
  ) as t(nome, tabela, contador) loop
    d := pg_get_functiondef(f.nome::regprocedure);
    if position('so_pdf' in d) > 0 then continue; end if;
    novo := replace(d, format('select autorizada, true into v_aut, v_achou from %s where chave = v_chave;', f.tabela),
      format(E'delete from %s where chave = v_chave and so_pdf;\n    select autorizada, true into v_aut, v_achou from %s where chave = v_chave;', f.tabela, f.tabela));
    if novo = d then raise exception 'âncora da substituição não achada em %', f.nome; end if;
    d := novo;
    novo := replace(d, format('if not exists (select 1 from %s where chave = e->>''chave'') then %s', f.tabela, f.contador),
      format('if not exists (select 1 from %s where chave = e->>''chave'' and not so_pdf) then %s', f.tabela, f.contador));
    if novo = d then raise exception 'âncora do evento não achada em %', f.nome; end if;
    execute novo;
  end loop;
end $$;
