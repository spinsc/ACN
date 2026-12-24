-- PLANO_COMERCIAL.md, Onda 0 (0.5), 24/12/2026, pedido do Matheus: o Fiscal devolve a OP ao Comercial com uma categoria (o que impede a nota), como os outros setores.
-- A lista de categorias aceitas em op_devolucoes ganha as quatro novas do Fiscal ("outro" já existia). Só a trava da coluna muda; nenhum dado é mexido.
-- Reverter: comercial_devolucao_do_fiscal_reverter.sql
alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
  check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu', 'carro_nao_chegou', 'peca_nao_instala', 'venda_errada', 'falta_veiculo', 'falta_prazo', 'dados_cliente', 'valor_frete', 'empresa_nota', 'itens_venda'));
