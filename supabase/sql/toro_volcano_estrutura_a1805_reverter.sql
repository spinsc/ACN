-- Desfaz toro_volcano_estrutura_a1805.sql: apaga só o que foi gravado com a marca da cópia.
do $$
declare
  v_volcano constant uuid := '9a8d66bb-36e2-4265-a5bd-656ff7c807cc';
  v_marca   constant text := 'Claude — planilha OPL 793 (Toro Freedom) copiada p/ Volcano 4x4, OP A1805, 30/11/2026';
begin
  delete from public.veiculo_regra_condicoes where regra_id in (select id from public.veiculo_regras where veiculo_id = v_volcano and criado_por_nome = v_marca);
  delete from public.veiculo_regra_materiais where regra_id in (select id from public.veiculo_regras where veiculo_id = v_volcano and criado_por_nome = v_marca);
  delete from public.veiculo_regras where veiculo_id = v_volcano and criado_por_nome = v_marca;
  delete from public.veiculo_item_materiais where veiculo_id = v_volcano and criado_por_nome = v_marca;
end $$;
