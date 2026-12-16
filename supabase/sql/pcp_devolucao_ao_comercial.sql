-- PCP, Onda 4, item 4.3 do PLANO_PCP.md (decisão D8 do Matheus, 16/12/2026): o PCP devolve ao Comercial com lista própria de categorias (dado errado na venda, falta o veículo,
-- falta prazo ou previsão do carro, outro). Só AMPLIA o que a tabela aceita: nenhuma linha muda e o site antigo continua gravando como antes.
alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
  check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu', 'carro_nao_chegou', 'peca_nao_instala', 'venda_errada', 'falta_veiculo', 'falta_prazo'));
