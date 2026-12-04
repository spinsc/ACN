-- Desfaz fiscal_entradas_e2.sql (03/12/2026). Tira a coluna `fornecedor_id` das notas de entrada (a ligação com o cadastro de fornecedores se perde) e as duas funções.
-- NÃO desfaz o que a E2 gravou no cadastro de fornecedores (CNPJ gravado em cadastro que não tinha, fornecedor criado a partir de nota): isso é dado do Compras e fica; confira antes com
--   select count(*) from public.compras_fornecedores where observacao like 'Cadastrado a partir de uma nota de entrada%';
set local lock_timeout = '3s';
-- ATENÇÃO: a E2 também refez `fiscal_entrada_guardar` (ligação automática). Para voltar à de antes, rode só o trecho `create or replace function public.fiscal_entrada_guardar …` de fiscal_entradas.sql
-- ANTES de rodar o resto deste arquivo (o código novo da tela lê `ligadas_auto`, que some do resultado; a tela trata a falta como zero).
drop function if exists public.fiscal_entrada_fornecedor_ligar(text, uuid, jsonb);
drop function if exists public.fiscal_entrada_fornecedor_desligar(text);
drop index if exists public.fiscal_entradas_fornecedor_idx;
alter table public.fiscal_entradas drop column if exists fornecedor_ligado_por_id, drop column if exists fornecedor_ligado_em, drop column if exists fornecedor_id;
