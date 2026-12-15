-- Desfaz xre300_nucleon_suportes_e_controlador_m01_a1836: apaga só as 7 linhas marcadas (6 suportes do Nucleon e o suporte do controlador 1323).
delete from veiculo_item_materiais
where veiculo_id = '46673d33-6953-4ac3-b97f-874e9477bde8'
  and criado_por_nome = 'Matheus Spinelli — OP A1836 (XRE300), suportes do Nucleon e controlador M01, 04/12/2026';
