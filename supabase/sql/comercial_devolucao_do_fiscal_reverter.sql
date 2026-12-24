-- Desfaz comercial_devolucao_do_fiscal.sql. Só vale enquanto nenhuma devolução usa as categorias do Fiscal (o histórico não se apaga).
do $$
begin
  if not exists (select 1 from public.op_devolucoes where categoria in ('dados_cliente', 'valor_frete', 'empresa_nota', 'itens_venda')) then
    alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
    alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
      check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu', 'carro_nao_chegou', 'peca_nao_instala', 'venda_errada', 'falta_veiculo', 'falta_prazo'));
  else
    raise exception 'há devoluções com categoria do Fiscal: a lista não pode voltar';
  end if;
end $$;
