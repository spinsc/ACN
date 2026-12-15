-- Desfaz ranger_xls_cd_interled2_vermelho_frente_d0841: apaga só as 8 linhas marcadas do Interled2 (225) no veículo Ranger XLS CD.
delete from veiculo_item_materiais
where veiculo_id = '6e7e4621-da94-40a0-a6ad-56867fbf1ab2'
  and item_id = '6f753c5e-ffb8-42f4-a005-0e08779d5878'
  and criado_por_nome = 'Matheus Spinelli — OP D0841 (Ranger XLS CD), Interled2 da frente igual ao da Daily, 04/12/2026';
