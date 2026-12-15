-- Desfaz xre300_sahara_adv_sirene_lf40_e_controlador_m01_a1806: apaga só as 6 linhas marcadas do veículo XRE 300 SAHARA ADV.
delete from veiculo_item_materiais
where veiculo_id = '260db959-21d8-481e-a3f7-f740885c2414'
  and criado_por_nome = 'Matheus Spinelli — lote A1806 (XRE 300 SAHARA ADV), sirene LF40 e controlador M01, 04/12/2026';
