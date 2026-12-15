-- Desfaz fastback_200_estrutura_a1790: devolve as 10 OPs (A1790.2611 e 1895.2612/1 a /9) ao veículo "Fastback 200",
-- apaga o veículo à parte (com tudo o que tem) e o padrão que foi gravado no Fastback 200 (que não tinha nada antes).
-- As linhas do histórico (audit_log e logs_movimentacao_opl) da troca de veículo ficam, de propósito.
do $$
declare
  v_std constant uuid := '5a7e7d16-c149-4ee6-828c-4241a3d96c90';
  v_marca constant text := 'Matheus Spinelli — planilha OPL A1790 (Fastback 200), 11/12/2026';
  v_marca_esp constant text := 'Matheus Spinelli — planilha OPL A1790 (Fastback, interled traseiro só 1790/1895), 11/12/2026';
  v_esp uuid;
begin
  select id into v_esp from veiculos where criado_por_nome = v_marca_esp;
  if v_esp is not null then
    update oples set veiculo_id = v_std where veiculo_id = v_esp;
    delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = v_esp);
    delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = v_esp);
    delete from veiculo_regras where veiculo_id = v_esp;
    delete from veiculo_item_materiais where veiculo_id = v_esp;
    delete from veiculos where id = v_esp;
  end if;
  delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = v_std and criado_por_nome = v_marca);
  delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = v_std and criado_por_nome = v_marca);
  delete from veiculo_regras where veiculo_id = v_std and criado_por_nome = v_marca;
  delete from veiculo_item_materiais where veiculo_id = v_std and criado_por_nome = v_marca;
end $$;
