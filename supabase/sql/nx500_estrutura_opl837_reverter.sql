-- Desfaz nx500_estrutura_opl837: apaga só o que foi gravado na HONDA NX 500 2026 (que não tinha nada antes).
delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = '78af53c5-1598-4b35-ae40-bc56444088c2' and criado_por_nome = 'Matheus Spinelli — planilha OPL 837 (NX 500), 10/12/2026');
delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = '78af53c5-1598-4b35-ae40-bc56444088c2' and criado_por_nome = 'Matheus Spinelli — planilha OPL 837 (NX 500), 10/12/2026');
delete from veiculo_regras where veiculo_id = '78af53c5-1598-4b35-ae40-bc56444088c2' and criado_por_nome = 'Matheus Spinelli — planilha OPL 837 (NX 500), 10/12/2026';
delete from veiculo_item_materiais where veiculo_id = '78af53c5-1598-4b35-ae40-bc56444088c2' and criado_por_nome = 'Matheus Spinelli — planilha OPL 837 (NX 500), 10/12/2026';
