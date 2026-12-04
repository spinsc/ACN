-- Perfil único de empresa (04/12/2026, pedido do Matheus: "o sistema é para uma empresa, mas a empresa tem 2 CNPJ com tributação diferente";
-- a operação é uma só e só o que é fiscal, financeiro e custo é tratado por CNPJ).
--
-- O perfil de cada empresa é a linha dela em `fiscal_emitentes` (já existia: CNPJ, regime, série, endereço) e a CHAVE é o `codigo` ('ACN', 'DETECH'),
-- que já é única e já é a chave estrangeira de `fiscal_regras.emitente`. Esta migração só acrescenta o que faltava para o perfil servir ao sistema inteiro:
--   • `apelidos`: outras formas de escrever a empresa que aparecem em texto antigo (o `codigo` sempre vale, com ou sem acento e caixa);
--   • `letra_op`: a letra do número da OP (A = ACN, D = DETECH);
--   • três funções de LEITURA, para o texto de empresa que já existe no banco ("ACN", "Detech", "DETECH", "ACN e Detech") ser entendido sem regravar nada:
--       empresas_do_texto(texto) → as empresas que o texto cita (lista);  empresa_codigo(texto) → a empresa, só quando o texto cita UMA;
--       empresa_do_cnpj(cnpj) → a empresa dona daquele CNPJ.
-- Nenhuma linha de nenhuma outra tabela é mexida. Sem política, gatilho nem índice em tabela de muitas telas (por isso sem ensaio de custo).
-- Regra para o que nascer daqui em diante (CLAUDE.md, "Uma operação, dois CNPJ"): tabela nova de documento fiscal ou financeiro leva
--   empresa text not null references public.fiscal_emitentes(codigo) on update cascade
-- e nunca texto livre.

alter table public.fiscal_emitentes
  add column if not exists apelidos text[] not null default '{}',
  add column if not exists letra_op text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'fiscal_emitentes_letra_op_check') then
    alter table public.fiscal_emitentes add constraint fiscal_emitentes_letra_op_check check (letra_op is null or letra_op ~ '^[A-Z]$');
  end if;
end $$;
create unique index if not exists fiscal_emitentes_letra_op_key on public.fiscal_emitentes (letra_op) where letra_op is not null;

comment on column public.fiscal_emitentes.apelidos is 'Outras formas de escrever a empresa em texto antigo (o codigo sempre vale). Lidas por empresas_do_texto().';
comment on column public.fiscal_emitentes.letra_op is 'A letra do número da OP desta empresa (A = ACN, D = DETECH).';

-- o que já se sabe das duas empresas (só as colunas novas; o resto do perfil é preenchido à parte, com o cartão CNPJ)
update public.fiscal_emitentes set letra_op = 'A', apelidos = array['ACN SINAL VERDE', 'SINAL VERDE'] where codigo = 'ACN' and letra_op is null;
update public.fiscal_emitentes set letra_op = 'D', apelidos = array['LEDFLEX'] where codigo = 'DETECH' and letra_op is null;

-- texto sem acento, em maiúscula, só letras e números, palavras separadas por UM espaço ("  Détech " → "DETECH")
create or replace function public.empresa_texto_norm(p_texto text) returns text
language sql stable set search_path = public, extensions as $$
  select trim(regexp_replace(upper(extensions.unaccent(coalesce(p_texto, ''))), '[^A-Z0-9]+', ' ', 'g'));
$$;

-- as empresas que o texto cita, pelo código ou por um apelido, como PALAVRA INTEIRA ("ACNE" não é ACN). "ACN e Detech" devolve as duas.
create or replace function public.empresas_do_texto(p_texto text) returns text[]
language sql stable set search_path = public, extensions as $$
  with t as (select ' ' || public.empresa_texto_norm(p_texto) || ' ' as x)
  select coalesce(array_agg(e.codigo order by e.codigo), '{}'::text[])
  from public.fiscal_emitentes e, t
  where exists (
    select 1 from unnest(array[e.codigo] || e.apelidos) a
    where public.empresa_texto_norm(a) <> '' and position(' ' || public.empresa_texto_norm(a) || ' ' in t.x) > 0);
$$;

-- a empresa do texto, SÓ quando ele cita uma (vazio, desconhecido ou "as duas" devolvem nulo: nunca se chuta)
create or replace function public.empresa_codigo(p_texto text) returns text
language sql stable set search_path = public, extensions as $$
  select case when cardinality(v) = 1 then v[1] end from (select public.empresas_do_texto(p_texto) as v) s;
$$;

-- a empresa dona do CNPJ (só CNPJ completo, 14 dígitos, com ou sem pontuação)
create or replace function public.empresa_do_cnpj(p_cnpj text) returns text
language sql stable set search_path = public, extensions as $$
  select e.codigo from public.fiscal_emitentes e
  where length(regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g')) = 14
    and regexp_replace(coalesce(e.cnpj, ''), '\D', '', 'g') = regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g')
  limit 1;
$$;

-- quem entrou executa; a chave pública não (padrão do banco)
revoke all on function public.empresa_texto_norm(text), public.empresas_do_texto(text), public.empresa_codigo(text), public.empresa_do_cnpj(text) from public, anon;
grant execute on function public.empresa_texto_norm(text), public.empresas_do_texto(text), public.empresa_codigo(text), public.empresa_do_cnpj(text) to authenticated;
