-- Desfaz creta_comfort_chicotes_a1905.sql: apaga só as 3 regras criadas por ele. Não mexe em lista de material já salva em OP.
do $$
declare
  v_marca constant text := 'Matheus Spinelli — lista de chicotes (OP A1905), 16/12/2026';
begin
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where criado_por_nome = v_marca);
  delete from veiculo_regras where criado_por_nome = v_marca;
end $$;
