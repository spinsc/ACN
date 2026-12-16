-- Reverte pcp_devolucao_ao_comercial.sql. Só serve antes de haver devolução ao Comercial com as categorias novas (senão a lista antiga recusa a linha que já existe).
alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
  check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu', 'carro_nao_chegou', 'peca_nao_instala'));
