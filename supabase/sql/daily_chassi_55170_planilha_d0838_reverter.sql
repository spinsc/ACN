-- Desfaz daily_chassi_55170_planilha_d0838.sql: tira os 8 materiais da barra e volta o parafuso para o 303.
do $$
declare
  v_daily constant uuid := 'd038ea7c-c712-44d3-aea4-8e8bdb16afb7';
  v_marca constant text := 'Matheus Spinelli — planilha OPL D0838 (Daily 55-170), 16/12/2026';
  v_marca_chicote constant text := 'Matheus Spinelli — chicotes da OP D0838, 16/12/2026';
begin
  delete from veiculo_item_materiais where veiculo_id = v_daily and criado_por_nome = v_marca;
  update veiculo_regra_materiais m set material_item_id = (select id from cadastro_itens where codigo = '303' and ativo)
    from veiculo_regras r
   where r.id = m.regra_id and r.veiculo_id = v_daily and r.criado_por_nome = v_marca_chicote
     and m.material_item_id = (select id from cadastro_itens where codigo = '2253' and ativo);
end $$;
