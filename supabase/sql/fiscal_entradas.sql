-- Entrada de notas contra a empresa (03/12/2026, fatia E1 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md; decisões do Matheus no mesmo dia: lançam Fiscal, Financeiro e Compras;
-- o XML mora no banco; as notas do mês chegam em lote). A pessoa solta os XMLs das notas que os fornecedores emitiram CONTRA a ACN e a DETECH e o sistema as guarda:
-- cabeçalho, itens, parcelas da cobrança e o XML inteiro. Nada aqui muda tabela existente: SEIS TABELAS NOVAS e UMA função. O repositório é público; as notas moram só no banco.
--
-- Desenho (o mesmo molde do arquivo de notas emitidas, fiscal_arquivo_de_notas.sql):
--  * fiscal_entradas               o cabeçalho de cada nota (sem dinheiro, sem XML): é o que as listas leem. A EMPRESA (ACN ou DETECH) é decidida AQUI pelo CNPJ do destinatário.
--  * fiscal_entradas_valores       os totais da nota (política etapa17_valores: só quem vê valores).
--  * fiscal_entradas_itens         o que cada item é (código do fornecedor, descrição, NCM, CEST, CFOP, unidade, quantidade, código de barras, origem): sem dinheiro.
--  * fiscal_entradas_itens_valores o preço e os acréscimos de cada item (IPI, ST, frete, desconto, outras): só quem vê valores.
--  * fiscal_entradas_parcelas      a cobrança da nota (vencimento e valor de cada duplicata): só quem vê valores (a parcela traz o dinheiro).
--  * fiscal_entradas_arquivos      o XML inteiro (traz os valores): só quem vê valores.
--  * fiscal_entradas_eventos       cancelamento e carta de correção de uma nota JÁ guardada.
--  * fiscal_entrada_guardar(...)   a ÚNICA porta de gravação do front: tudo ou nada por chamada, confere a permissão, RECUSA a nota que não é para uma empresa cadastrada,
--                                  não regrava o que já estava guardado e nunca cria fornecedor, item ou título (isso são as fatias seguintes).
-- Quem lê: Fiscal, Financeiro, Compras e Logística (o dinheiro e o XML, só com "Ver valores"). Quem grava: Fiscal, Financeiro e Compras (e "Ver valores", porque o XML traz valores).
-- Custo do banco: só tabelas novas, nenhuma política, gatilho ou índice de tabela existente foi tocado (por isso não houve ensaio de custo; `/saude-banco` depois de publicar).
-- Para desfazer: fiscal_entradas_reverter.sql (APAGA as notas guardadas: só com o OK do usuário).

set local lock_timeout = '3s';

create table if not exists public.fiscal_entradas (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique check (chave ~ '^[0-9]{44}$'),
  emitente_cnpj text not null,          -- só dígitos: o fornecedor (a ligação com o cadastro de fornecedores é a fatia E2)
  emitente_nome text,
  emitente_uf text,
  emitente_ie text,
  modelo text,                          -- 55 = NF-e
  serie integer,
  numero bigint not null,
  emissao_dia date,                     -- o dia como a nota o escreve (nunca convertido de fuso)
  destinatario_doc text not null,       -- só dígitos: o CNPJ da NOSSA empresa
  destinatario_nome text,
  empresa text not null,                -- fiscal_emitentes.codigo (ACN ou DETECH), decidido pelo banco a partir do CNPJ do destinatário
  natureza text,
  fin_nfe text,                         -- 1 normal, 2 complementar, 3 ajuste, 4 devolução
  autorizada boolean,                   -- nulo = o arquivo não traz o protocolo
  cstat text,
  qtd_itens integer not null default 0,
  qtd_parcelas integer not null default 0,
  bloqueios integer not null default 0, -- o que a conferência achou NO DIA em que foi guardada
  alertas integer not null default 0,
  regras text[] not null default '{}',
  arquivo text,                         -- nome do arquivo de onde veio
  inf_adicional text,                   -- o texto livre da nota (onde costuma vir o chassi da remessa de veículo)
  importada_em timestamptz not null default now(),
  importada_por_id uuid                 -- auth_usuarios.id (pessoa é o ID)
);
create index if not exists fiscal_entradas_emissao_idx on public.fiscal_entradas (emissao_dia desc);
create index if not exists fiscal_entradas_emitente_idx on public.fiscal_entradas (emitente_cnpj);

create table if not exists public.fiscal_entradas_valores (
  chave text primary key references public.fiscal_entradas(chave) on delete cascade,
  valor_nf numeric(14,2), valor_produtos numeric(14,2), valor_frete numeric(14,2), valor_desconto numeric(14,2),
  valor_outras numeric(14,2), valor_ipi numeric(14,2), valor_st numeric(14,2)
);

create table if not exists public.fiscal_entradas_itens (
  chave text not null references public.fiscal_entradas(chave) on delete cascade,
  n integer not null,
  codigo text, descricao text, ncm text, cest text, cfop text, unidade text,
  quantidade numeric(15,4), ean text, origem text, cst text, x_ped text,
  primary key (chave, n)
);

create table if not exists public.fiscal_entradas_itens_valores (
  chave text not null,
  n integer not null,
  valor_unitario numeric(21,10), valor_total numeric(14,2), valor_frete numeric(14,2), valor_desconto numeric(14,2),
  valor_outras numeric(14,2), valor_ipi numeric(14,2), valor_st numeric(14,2),
  primary key (chave, n),
  foreign key (chave, n) references public.fiscal_entradas_itens(chave, n) on delete cascade
);

create table if not exists public.fiscal_entradas_parcelas (
  chave text not null references public.fiscal_entradas(chave) on delete cascade,
  n integer not null,
  numero text, vencimento date, valor numeric(14,2),
  primary key (chave, n)
);

create table if not exists public.fiscal_entradas_arquivos (
  ref text primary key,                 -- a chave da nota; 'ev:<chave>:<tipo>:<seq>' no evento
  tipo text not null check (tipo in ('nota', 'evento')),
  xml text not null,
  tamanho integer not null,
  guardado_em timestamptz not null default now()
);

create table if not exists public.fiscal_entradas_eventos (
  id uuid primary key default gen_random_uuid(),
  chave text not null references public.fiscal_entradas(chave) on delete cascade,
  tp_evento text not null,              -- 110111 cancelamento, 110110 carta de correção
  sequencia integer not null default 1,
  data_dia date, texto text, cstat text, arquivo text,
  importado_em timestamptz not null default now(),
  importado_por_id uuid,
  unique (chave, tp_evento, sequencia)
);

-- ── Quem lê e quem grava ──
-- Leitura: as quatro abas que usam a nota. Gravação: Fiscal, Financeiro e Compras (a Logística só lê). Dinheiro e XML: também exigem "ver valores".
do $$
declare
  t text;
  sem_dinheiro text[] := array['fiscal_entradas', 'fiscal_entradas_itens', 'fiscal_entradas_eventos'];
  com_dinheiro text[] := array['fiscal_entradas_valores', 'fiscal_entradas_itens_valores', 'fiscal_entradas_parcelas', 'fiscal_entradas_arquivos'];
  le_abas text := $q$(select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica']))$q$;
  grava_abas text := $q$(select public.tem_alguma_aba(array['fiscal','financeiro','compras']))$q$;
  vv text := $q$(select public.pode_ver_valores())$q$;
begin
  foreach t in array sem_dinheiro || com_dinheiro loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('drop policy if exists etapa17_le on public.%I', t);
    execute format('drop policy if exists etapa17_grava_i on public.%I', t);
    execute format('drop policy if exists etapa17_grava_u on public.%I', t);
    execute format('drop policy if exists etapa17_grava_d on public.%I', t);
  end loop;
  foreach t in array sem_dinheiro loop
    execute format('create policy etapa17_le on public.%I for select to authenticated using (%s)', t, le_abas);
    execute format('create policy etapa17_grava_i on public.%I for insert to authenticated with check (%s)', t, grava_abas);
    execute format('create policy etapa17_grava_u on public.%I for update to authenticated using (%s) with check (%s)', t, grava_abas, grava_abas);
    execute format('create policy etapa17_grava_d on public.%I for delete to authenticated using (%s)', t, grava_abas);
  end loop;
  foreach t in array com_dinheiro loop
    execute format('create policy etapa17_le on public.%I for select to authenticated using (%s and %s)', t, le_abas, vv);
    execute format('create policy etapa17_grava_i on public.%I for insert to authenticated with check (%s and %s)', t, grava_abas, vv);
    execute format('create policy etapa17_grava_u on public.%I for update to authenticated using (%s and %s) with check (%s and %s)', t, grava_abas, vv, grava_abas, vv);
    execute format('create policy etapa17_grava_d on public.%I for delete to authenticated using (%s and %s)', t, grava_abas, vv);
  end loop;
end $$;

-- ── A porta de gravação ──
-- `p_notas` é uma lista JSON; cada nota traz o cabeçalho, `valores` (objeto), `itens` (lista), `parcelas` (lista) e `xml`. `p_eventos` traz os eventos (cancelamento etc.), cada um com `xml`.
-- A EMPRESA e o direito de entrar vêm do CNPJ do destinatário contra fiscal_emitentes (ativo): nota que não é nossa vai para `recusadas` (com o motivo) e NÃO é gravada.
-- Uma nota já guardada NÃO é regravada, salvo a que estava sem protocolo (autorizada nula) e agora vem com ele. Evento de nota que não está guardada é contado em `eventos_sem_nota` e ignorado.
create or replace function public.fiscal_entrada_guardar(p_notas jsonb default '[]'::jsonb, p_eventos jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  e jsonb; it jsonb; pc jsonb; v jsonb;
  v_ator uuid; v_empresa text; v_aut boolean; v_achou boolean; v_n int; v_chave text;
  novas int := 0; atualizadas int := 0; repetidas int := 0;
  ev_novos int := 0; ev_repetidos int := 0; ev_sem_nota int := 0;
  recusadas jsonb := '[]'::jsonb;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) then
    raise exception 'Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras guarda notas de entrada.' using errcode = '42501';
  end if;
  if not (select public.pode_ver_valores()) then
    raise exception 'Sem permissão: quem não vê valores não guarda notas (o XML traz os valores).' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();

  for e in select * from jsonb_array_elements(coalesce(p_notas, '[]'::jsonb)) loop
    v_chave := e->>'chave';
    if v_chave is null or v_chave !~ '^[0-9]{44}$' then
      recusadas := recusadas || jsonb_build_object('chave', coalesce(v_chave, ''), 'motivo', 'chave');
      continue;
    end if;
    select codigo into v_empresa from public.fiscal_emitentes
      where coalesce(ativo, true) and regexp_replace(coalesce(cnpj, ''), '\D', '', 'g') = regexp_replace(coalesce(e->>'destinatario_doc', ''), '\D', '', 'g') limit 1;
    if v_empresa is null then
      recusadas := recusadas || jsonb_build_object('chave', v_chave, 'motivo', 'destinatario');
      continue;
    end if;

    select autorizada, true into v_aut, v_achou from public.fiscal_entradas where chave = v_chave;
    if coalesce(v_achou, false) and not (v_aut is null and (e->>'autorizada') is not null) then repetidas := repetidas + 1; continue; end if;
    if coalesce(v_achou, false) then
      update public.fiscal_entradas set autorizada = nullif(e->>'autorizada', '')::boolean, cstat = e->>'cstat', bloqueios = coalesce((e->>'bloqueios')::int, 0), alertas = coalesce((e->>'alertas')::int, 0),
        regras = coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), arquivo = e->>'arquivo', importada_em = now(), importada_por_id = v_ator
        where chave = v_chave;
      atualizadas := atualizadas + 1;
    else
      insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, emitente_uf, emitente_ie, modelo, serie, numero, emissao_dia, destinatario_doc, destinatario_nome, empresa,
        natureza, fin_nfe, autorizada, cstat, qtd_itens, qtd_parcelas, bloqueios, alertas, regras, arquivo, inf_adicional, importada_por_id)
      values (v_chave, regexp_replace(e->>'emitente_cnpj', '\D', '', 'g'), e->>'emitente_nome', e->>'emitente_uf', e->>'emitente_ie', e->>'modelo', nullif(e->>'serie', '')::int,
        (e->>'numero')::bigint, nullif(e->>'emissao_dia', '')::date, regexp_replace(e->>'destinatario_doc', '\D', '', 'g'), e->>'destinatario_nome', v_empresa,
        e->>'natureza', e->>'fin_nfe', nullif(e->>'autorizada', '')::boolean, e->>'cstat',
        coalesce(jsonb_array_length(coalesce(e->'itens', '[]'::jsonb)), 0), coalesce(jsonb_array_length(coalesce(e->'parcelas', '[]'::jsonb)), 0),
        coalesce((e->>'bloqueios')::int, 0), coalesce((e->>'alertas')::int, 0),
        coalesce(array(select jsonb_array_elements_text(e->'regras')), '{}'), e->>'arquivo', e->>'inf_adicional', v_ator);
      novas := novas + 1;

      v := coalesce(e->'valores', '{}'::jsonb);
      insert into public.fiscal_entradas_valores (chave, valor_nf, valor_produtos, valor_frete, valor_desconto, valor_outras, valor_ipi, valor_st)
      values (v_chave, nullif(v->>'valor_nf', '')::numeric, nullif(v->>'valor_produtos', '')::numeric, nullif(v->>'valor_frete', '')::numeric, nullif(v->>'valor_desconto', '')::numeric,
        nullif(v->>'valor_outras', '')::numeric, nullif(v->>'valor_ipi', '')::numeric, nullif(v->>'valor_st', '')::numeric);

      for it in select * from jsonb_array_elements(coalesce(e->'itens', '[]'::jsonb)) loop
        insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, ncm, cest, cfop, unidade, quantidade, ean, origem, cst, x_ped)
        values (v_chave, (it->>'n')::int, it->>'codigo', it->>'descricao', it->>'ncm', it->>'cest', it->>'cfop', it->>'unidade', nullif(it->>'quantidade', '')::numeric,
          it->>'ean', it->>'origem', it->>'cst', it->>'x_ped');
        insert into public.fiscal_entradas_itens_valores (chave, n, valor_unitario, valor_total, valor_frete, valor_desconto, valor_outras, valor_ipi, valor_st)
        values (v_chave, (it->>'n')::int, nullif(it->>'valor_unitario', '')::numeric, nullif(it->>'valor_total', '')::numeric, nullif(it->>'valor_frete', '')::numeric,
          nullif(it->>'valor_desconto', '')::numeric, nullif(it->>'valor_outras', '')::numeric, nullif(it->>'valor_ipi', '')::numeric, nullif(it->>'valor_st', '')::numeric);
      end loop;

      for pc in select * from jsonb_array_elements(coalesce(e->'parcelas', '[]'::jsonb)) loop
        insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor)
        values (v_chave, (pc->>'n')::int, pc->>'numero', nullif(pc->>'vencimento', '')::date, nullif(pc->>'valor', '')::numeric);
      end loop;
    end if;
    insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho) values (v_chave, 'nota', e->>'xml', length(e->>'xml'))
      on conflict (ref) do update set xml = excluded.xml, tamanho = excluded.tamanho, guardado_em = now();
  end loop;

  for e in select * from jsonb_array_elements(coalesce(p_eventos, '[]'::jsonb)) loop
    if not exists (select 1 from public.fiscal_entradas where chave = e->>'chave') then ev_sem_nota := ev_sem_nota + 1; continue; end if;
    insert into public.fiscal_entradas_eventos (chave, tp_evento, sequencia, data_dia, texto, cstat, arquivo, importado_por_id)
    values (e->>'chave', e->>'tp_evento', coalesce(nullif(e->>'sequencia', '')::int, 1), nullif(e->>'data_dia', '')::date, e->>'texto', e->>'cstat', e->>'arquivo', v_ator)
    on conflict (chave, tp_evento, sequencia) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 0 then ev_repetidos := ev_repetidos + 1; continue; end if;
    ev_novos := ev_novos + 1;
    insert into public.fiscal_entradas_arquivos (ref, tipo, xml, tamanho)
    values ('ev:' || (e->>'chave') || ':' || (e->>'tp_evento') || ':' || coalesce(nullif(e->>'sequencia', ''), '1'), 'evento', e->>'xml', length(e->>'xml'))
    on conflict (ref) do nothing;
  end loop;

  return jsonb_build_object('novas', novas, 'atualizadas', atualizadas, 'repetidas', repetidas, 'recusadas', recusadas,
    'eventos_novos', ev_novos, 'eventos_repetidos', ev_repetidos, 'eventos_sem_nota', ev_sem_nota);
end;
$$;
revoke all on function public.fiscal_entrada_guardar(jsonb, jsonb) from public, anon;
grant execute on function public.fiscal_entrada_guardar(jsonb, jsonb) to authenticated;
