-- Desfaz tracker_barra_196_198_rack_alto: apaga só as 18 linhas marcadas das barras 196 e 198 na Tracker.
delete from veiculo_item_materiais
where veiculo_id = 'af10a188-735c-4084-93da-9a957e194b6a'
  and criado_por_nome = 'Matheus Spinelli — barra sinalizadora da Tracker com rack alto, 08/12/2026';
