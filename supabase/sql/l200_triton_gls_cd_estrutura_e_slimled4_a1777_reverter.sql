-- Desfaz l200_triton_gls_cd_estrutura_e_slimled4_a1777: apaga tudo o que foi gravado no veículo "L200 Triton Sport GLS CD"
-- (que não tinha nada antes). A L200 TRITON (60361940…) não foi tocada.
delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = 'fc6b7964-06e7-4636-8384-a7796a22082d' and criado_por_nome = 'Matheus Spinelli — OP A1777 (L200 Triton Sport GLS CD), 04/12/2026');
delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = 'fc6b7964-06e7-4636-8384-a7796a22082d' and criado_por_nome = 'Matheus Spinelli — OP A1777 (L200 Triton Sport GLS CD), 04/12/2026');
delete from veiculo_regras where veiculo_id = 'fc6b7964-06e7-4636-8384-a7796a22082d' and criado_por_nome = 'Matheus Spinelli — OP A1777 (L200 Triton Sport GLS CD), 04/12/2026';
delete from veiculo_item_materiais where veiculo_id = 'fc6b7964-06e7-4636-8384-a7796a22082d' and criado_por_nome = 'Matheus Spinelli — OP A1777 (L200 Triton Sport GLS CD), 04/12/2026';
