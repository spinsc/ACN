-- Desfaz montana_a1906_estrutura.sql: tira SÓ o que aquela gravação criou na Montana (pela marca). Listas de material de OP não são mexidas.
do $$
declare
  v_montana constant uuid := '1960f579-0a8a-4fc2-81a2-4bdc6c97074e';
  v_marca   constant text := 'Matheus Spinelli — cópia da Strada e listas do Nucleon (OP A1906, Montana), 16/12/2026';
begin
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = v_montana and criado_por_nome = v_marca);
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = v_montana and criado_por_nome = v_marca);
  delete from veiculo_regras where veiculo_id = v_montana and criado_por_nome = v_marca;
  delete from veiculo_item_materiais where veiculo_id = v_montana and criado_por_nome = v_marca;
end $$;
