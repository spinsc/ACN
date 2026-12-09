-- Tipo da nota de entrada (08/12/2026, parte "tipo" de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md). Decisões do Matheus no mesmo dia:
--  * o tipo é guardado em PALAVRAS (industrialização, revenda, uso e consumo com o detalhe, ativo imobilizado, remessa de cliente, outra); o CFOP de entrada é calculado na leitura
--    pelo tipo e pelo estado, sem os códigos internos do sistema antigo;
--  * confirmam e mudam só o Fiscal e o Financeiro (o Compras e a Logística veem);
--  * a planilha que a empresa já classificou à mão pode ser solta na tela (nunca passa por cima do que uma pessoa confirmou).
-- Aqui: DUAS TABELAS NOVAS, DUAS FUNÇÕES e UM GATILHO numa tabela da própria entrada de notas (fiscal_entradas_arquivos, usada só por essa tela). Nenhuma linha existente muda;
-- a tabela dos chassis é preenchida a partir dos XMLs já guardados (dado derivado, em tabela nova).
-- Para desfazer: fiscal_entrada_tipos_reverter.sql (APAGA as classificações feitas: só com o OK do usuário).

set local lock_timeout = '3s';

create table if not exists public.fiscal_entradas_tipos (
  chave text primary key references public.fiscal_entradas(chave) on delete cascade,
  tipo text not null check (tipo in ('industrializacao', 'revenda', 'uso_consumo', 'ativo', 'remessa_cliente', 'outra')),
  detalhe text check (detalhe is null or length(detalhe) <= 40),   -- só no uso e consumo: combustível, alimentação...
  itens jsonb not null default '{}'::jsonb,                        -- item que é de outro tipo: {"3": {"tipo": "revenda", "detalhe": null}}
  cfop_planilha text,                                              -- o que a planilha trazia, para a tela mostrar quando difere do calculado
  origem text not null check (origem in ('pessoa', 'planilha')),
  confirmado_em timestamptz not null default clock_timestamp(),
  confirmado_por_id uuid                                           -- auth_usuarios.id (pessoa é o ID)
);

create table if not exists public.fiscal_entradas_veiculos (
  chave text not null references public.fiscal_entradas(chave) on delete cascade,
  chassi text not null check (chassi ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  primary key (chave, chassi)
);

alter table public.fiscal_entradas_tipos enable row level security;
alter table public.fiscal_entradas_veiculos enable row level security;
revoke all on public.fiscal_entradas_tipos from anon, public;
revoke all on public.fiscal_entradas_veiculos from anon, public;
revoke delete, truncate on public.fiscal_entradas_tipos from authenticated;
revoke insert, update, delete, truncate on public.fiscal_entradas_veiculos from authenticated;

drop policy if exists etapa17_le on public.fiscal_entradas_tipos;
drop policy if exists etapa17_grava_i on public.fiscal_entradas_tipos;
drop policy if exists etapa17_grava_u on public.fiscal_entradas_tipos;
create policy etapa17_le on public.fiscal_entradas_tipos for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica'])));
create policy etapa17_grava_i on public.fiscal_entradas_tipos for insert to authenticated
  with check ((select public.tem_alguma_aba(array['fiscal','financeiro'])));
create policy etapa17_grava_u on public.fiscal_entradas_tipos for update to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro']))) with check ((select public.tem_alguma_aba(array['fiscal','financeiro'])));

drop policy if exists etapa17_le on public.fiscal_entradas_veiculos;
create policy etapa17_le on public.fiscal_entradas_veiculos for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica'])));

-- ── O chassi sai do próprio XML ──
-- Nas remessas de veículo o chassi vem na etiqueta <chassi> ou escrito "CHASSI: ..." na descrição ou no complemento do item. Um só padrão pega os dois jeitos.
create or replace function public.fiscal_entrada_ler_chassis()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.tipo = 'nota' and exists (select 1 from public.fiscal_entradas e where e.chave = new.ref) then
    insert into public.fiscal_entradas_veiculos (chave, chassi)
    select new.ref, m.g[1]
      from regexp_matches(upper(new.xml), 'CHASSI[^A-Z0-9<]{0,6}([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9])', 'g') as m(g)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.fiscal_entrada_ler_chassis() from public, anon, authenticated;

drop trigger if exists fiscal_entrada_ler_chassis on public.fiscal_entradas_arquivos;
create trigger fiscal_entrada_ler_chassis after insert or update of xml on public.fiscal_entradas_arquivos
  for each row execute function public.fiscal_entrada_ler_chassis();

-- as notas que já estavam guardadas
insert into public.fiscal_entradas_veiculos (chave, chassi)
select a.ref, m.g[1]
  from public.fiscal_entradas_arquivos a
  join public.fiscal_entradas e on e.chave = a.ref,
  lateral regexp_matches(upper(a.xml), 'CHASSI[^A-Z0-9<]{0,6}([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9])', 'g') as m(g)
 where a.tipo = 'nota'
on conflict do nothing;

-- ── As pistas para sugerir: os CFOPs que o fornecedor pôs em cada nota, numa resposta só ──
create or replace function public.fiscal_entradas_cfops()
returns jsonb
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
  select coalesce(jsonb_object_agg(x.chave, x.cfops), '{}'::jsonb)
    from (select chave, jsonb_agg(distinct cfop) as cfops from public.fiscal_entradas_itens where cfop is not null group by chave) x;
$$;
revoke all on function public.fiscal_entradas_cfops() from public, anon;
grant execute on function public.fiscal_entradas_cfops() to authenticated;

-- ── A porta de gravação ──
-- p_linhas: [{chave, tipo, detalhe, itens, cfop_planilha, origem, antes}]. Tudo ou nada.
-- 'planilha' só preenche o que ninguém classificou. 'pessoa' só grava se a classificação ainda é a que a tela leu (`antes` = confirmado_em, vazio quando não havia).
create or replace function public.fiscal_entrada_classificar(p_linhas jsonb)
returns jsonb
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  l jsonb; v_chave text; v_tipo text; v_origem text; v_itens jsonb; v_atual timestamptz; v_ha boolean; v_ator uuid; v_n int;
  gravadas int := 0; ignoradas int := 0;
  tipos text[] := array['industrializacao', 'revenda', 'uso_consumo', 'ativo', 'remessa_cliente', 'outra'];
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro'])) then
    raise exception 'Sem permissão: só o Fiscal e o Financeiro classificam as notas de entrada.' using errcode = '42501';
  end if;
  v_ator := public.usuario_atual_id();
  for l in select * from jsonb_array_elements(coalesce(p_linhas, '[]'::jsonb)) loop
    v_chave := l->>'chave'; v_tipo := l->>'tipo'; v_origem := coalesce(l->>'origem', 'pessoa');
    v_itens := case when jsonb_typeof(l->'itens') = 'object' then l->'itens' else '{}'::jsonb end;
    if not exists (select 1 from public.fiscal_entradas where chave = v_chave) then
      raise exception 'Esta nota não está guardada no sistema. Atualize a lista.' using errcode = 'LT003';
    end if;
    if v_tipo is null or not (v_tipo = any (tipos)) or v_origem not in ('pessoa', 'planilha')
       or exists (select 1 from jsonb_each(v_itens) i where i.key !~ '^[0-9]{1,4}$' or coalesce(i.value->>'tipo', '') <> all (tipos)) then
      raise exception 'Escolha um tipo da lista.' using errcode = 'LT004';
    end if;

    if v_origem = 'planilha' then
      insert into public.fiscal_entradas_tipos (chave, tipo, detalhe, itens, cfop_planilha, origem, confirmado_por_id)
      values (v_chave, v_tipo, nullif(l->>'detalhe', ''), v_itens, nullif(l->>'cfop_planilha', ''), 'planilha', v_ator)
      on conflict (chave) do nothing;
      get diagnostics v_n = row_count;
      if v_n = 0 then ignoradas := ignoradas + 1; else gravadas := gravadas + 1; end if;
      continue;
    end if;

    select confirmado_em into v_atual from public.fiscal_entradas_tipos where chave = v_chave for update;
    v_ha := found;
    if (v_ha and v_atual is distinct from nullif(l->>'antes', '')::timestamptz) or (not v_ha and nullif(l->>'antes', '') is not null) then
      raise exception 'Outra pessoa mudou o tipo desta nota. Atualize a lista e confira.' using errcode = 'LT002';
    end if;
    if v_ha then
      update public.fiscal_entradas_tipos set tipo = v_tipo, detalhe = nullif(l->>'detalhe', ''), itens = v_itens, origem = 'pessoa',
        confirmado_em = clock_timestamp(), confirmado_por_id = v_ator where chave = v_chave;
    else
      insert into public.fiscal_entradas_tipos (chave, tipo, detalhe, itens, origem, confirmado_por_id)
      values (v_chave, v_tipo, nullif(l->>'detalhe', ''), v_itens, 'pessoa', v_ator);
    end if;
    gravadas := gravadas + 1;
  end loop;
  return jsonb_build_object('gravadas', gravadas, 'ignoradas', ignoradas);
end;
$$;
revoke all on function public.fiscal_entrada_classificar(jsonb) from public, anon;
grant execute on function public.fiscal_entrada_classificar(jsonb) to authenticated;
