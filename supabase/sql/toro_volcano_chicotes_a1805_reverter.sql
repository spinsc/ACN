-- Desfaz toro_volcano_chicotes_a1805.sql: apaga só as regras marcadas "Matheus Spinelli — chicotes da Volcano 4x4 (OP A1805), 03/12/2026".
do $$
declare v_marca constant text := 'Matheus Spinelli — chicotes da Volcano 4x4 (OP A1805), 03/12/2026';
begin
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regras where criado_por_nome = v_marca;
end $$;
