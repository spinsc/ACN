-- Reverte pcp_pedido_de_desenvolvimento.sql. ATENÇÃO: apagar as colunas perde o que foi anotado nelas (preciso para, prioridade, responsável e previsão); só com o OK do usuário.
drop function if exists public.pcp_pedir_desenvolvimento(jsonb, jsonb, jsonb);
alter table public.engenharia_desenvolvimento drop constraint if exists engenharia_desenvolvimento_prioridade_check;
alter table public.engenharia_desenvolvimento
  drop column if exists preciso_para,
  drop column if exists prioridade,
  drop column if exists responsavel_pedido_id,
  drop column if exists previsao_entrega;
