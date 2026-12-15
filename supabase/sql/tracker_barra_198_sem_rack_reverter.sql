-- Desfaz tracker_barra_198_sem_rack: apaga só as 9 linhas marcadas da barra 198 na Tracker.
delete from veiculo_item_materiais
where veiculo_id = 'af10a188-735c-4084-93da-9a957e194b6a'
  and criado_por_nome = 'Matheus Spinelli — barra sinalizadora da Tracker sem rack, 08/12/2026';
