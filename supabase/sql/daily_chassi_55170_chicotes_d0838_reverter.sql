-- Desfaz daily_chassi_55170_chicotes_d0838.sql: tira só as 3 regras gravadas por ele.
do $$
declare
  v_daily constant uuid := 'd038ea7c-c712-44d3-aea4-8e8bdb16afb7';
  v_marca constant text := 'Matheus Spinelli — chicotes da OP D0838, 16/12/2026';
begin
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = v_daily and criado_por_nome = v_marca);
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = v_daily and criado_por_nome = v_marca);
  delete from veiculo_regras where veiculo_id = v_daily and criado_por_nome = v_marca;
end $$;
