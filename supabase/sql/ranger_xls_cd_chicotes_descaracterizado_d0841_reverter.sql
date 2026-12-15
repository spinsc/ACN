-- Desfaz ranger_xls_cd_chicotes_descaracterizado_d0841: apaga só as 3 regras marcadas (condições e materiais saem em cascata
-- ou à mão, conforme as chaves; apague primeiro os filhos para não depender disso).
delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = '6e7e4621-da94-40a0-a6ad-56867fbf1ab2' and criado_por_nome = 'Matheus Spinelli — OP D0841 (Ranger XLS CD), chicotes do descaracterizado, 04/12/2026');
delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = '6e7e4621-da94-40a0-a6ad-56867fbf1ab2' and criado_por_nome = 'Matheus Spinelli — OP D0841 (Ranger XLS CD), chicotes do descaracterizado, 04/12/2026');
delete from veiculo_regras where veiculo_id = '6e7e4621-da94-40a0-a6ad-56867fbf1ab2' and criado_por_nome = 'Matheus Spinelli — OP D0841 (Ranger XLS CD), chicotes do descaracterizado, 04/12/2026';
