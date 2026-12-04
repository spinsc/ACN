-- Desfaz empresas_perfil_unico.sql (04/12/2026). Só as funções de leitura e as duas colunas novas do perfil; nenhum outro dado foi mexido.
-- ATENÇÃO: só reverter enquanto nenhuma tabela, visão ou função nova usar empresa_codigo(), empresas_do_texto() ou empresa_do_cnpj().
drop function if exists public.empresa_do_cnpj(text);
drop function if exists public.empresa_codigo(text);
drop function if exists public.empresas_do_texto(text);
drop function if exists public.empresa_texto_norm(text);
drop index if exists public.fiscal_emitentes_letra_op_key;
alter table public.fiscal_emitentes drop constraint if exists fiscal_emitentes_letra_op_check;
alter table public.fiscal_emitentes drop column if exists letra_op, drop column if exists apelidos;
