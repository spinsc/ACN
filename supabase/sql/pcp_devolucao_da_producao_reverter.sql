-- Desfaz pcp_devolucao_da_producao.sql. Não apaga dado: se já houver devolução com as categorias novas, a lista continua como está.
do $$
begin
  if not exists (select 1 from public.op_devolucoes where categoria in ('carro_nao_chegou', 'peca_nao_instala')) then
    alter table public.op_devolucoes drop constraint if exists op_devolucoes_categoria_check;
    alter table public.op_devolucoes add constraint op_devolucoes_categoria_check
      check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro', 'pcp_corrigiu'));
  end if;
end
$$;
