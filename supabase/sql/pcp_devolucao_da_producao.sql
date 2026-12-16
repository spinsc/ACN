-- PCP, Onda 4, item 4.2 do PLANO_PCP.md (decisão D7 do Matheus, 16/12/2026): a Produção e a Instalação do Telecom devolvem pela mesma porta, com duas categorias novas:
-- "O carro não chegou" (a OP volta com o kit pronto) e "Peça não instala". Só amplia o que a coluna aceita; nenhum dado muda.
alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
  check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu', 'carro_nao_chegou', 'peca_nao_instala'));
