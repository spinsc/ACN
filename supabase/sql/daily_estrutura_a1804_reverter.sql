-- Desfaz daily_estrutura_a1804.sql: apaga só as linhas marcadas "Matheus Spinelli — planilha OPL A1804 (Daily CD), 03/12/2026".
do $$
declare v_marca constant text := 'Matheus Spinelli — planilha OPL A1804 (Daily CD), 03/12/2026';
begin
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regras where criado_por_nome = v_marca;
  delete from veiculo_item_materiais where criado_por_nome = v_marca;
end $$;
