-- Desfaz tracker_estrutura_a1814.sql: apaga só as linhas marcadas "Claude — planilha OPL A1814 (Tracker), 27/11/2026".
do $$
declare v_marca constant text := 'Claude — planilha OPL A1814 (Tracker), 27/11/2026';
begin
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regras where criado_por_nome = v_marca;
  delete from veiculo_item_materiais where criado_por_nome = v_marca;
end $$;
