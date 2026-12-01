-- Desfaz ram_2500_estrutura_a1824.sql: apaga só as linhas marcadas "Claude — planilha OPL 1394 (Ram 2500, OP A1824), 01/12/2026".
do $$
declare v_marca constant text := 'Claude — planilha OPL 1394 (Ram 2500, OP A1824), 01/12/2026';
begin
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regras where criado_por_nome = v_marca;
  delete from veiculo_item_materiais where criado_por_nome = v_marca;
end $$;
