-- Desfaz cayenne_s_2006_estrutura_opl850: apaga só o que foi gravado no Porsche Cayenne S 2006 (que não tinha nada antes).
delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = 'cbaacd30-43ac-4006-ada3-2b3fe69d1007' and criado_por_nome = 'Matheus Spinelli — planilha OPL 850 (Cayenne S), 08/12/2026');
delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = 'cbaacd30-43ac-4006-ada3-2b3fe69d1007' and criado_por_nome = 'Matheus Spinelli — planilha OPL 850 (Cayenne S), 08/12/2026');
delete from veiculo_regras where veiculo_id = 'cbaacd30-43ac-4006-ada3-2b3fe69d1007' and criado_por_nome = 'Matheus Spinelli — planilha OPL 850 (Cayenne S), 08/12/2026';
delete from veiculo_item_materiais where veiculo_id = 'cbaacd30-43ac-4006-ada3-2b3fe69d1007' and criado_por_nome = 'Matheus Spinelli — planilha OPL 850 (Cayenne S), 08/12/2026';
