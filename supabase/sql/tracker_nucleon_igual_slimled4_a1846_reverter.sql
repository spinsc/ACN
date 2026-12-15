-- Desfaz tracker_nucleon_igual_slimled4_a1846: apaga só as 16 linhas do Nucleon e a regra da derivação marcadas na Tracker.
delete from veiculo_item_materiais
where veiculo_id = 'af10a188-735c-4084-93da-9a957e194b6a'
  and criado_por_nome = 'Matheus Spinelli — OP A1846 (Tracker), Nucleon igual ao Slimled4, 08/12/2026';
delete from veiculo_regra_condicoes where regra_id in (select id from veiculo_regras where veiculo_id = 'af10a188-735c-4084-93da-9a957e194b6a' and criado_por_nome = 'Matheus Spinelli — OP A1846 (Tracker), Nucleon igual ao Slimled4, 08/12/2026');
delete from veiculo_regra_materiais where regra_id in (select id from veiculo_regras where veiculo_id = 'af10a188-735c-4084-93da-9a957e194b6a' and criado_por_nome = 'Matheus Spinelli — OP A1846 (Tracker), Nucleon igual ao Slimled4, 08/12/2026');
delete from veiculo_regras where veiculo_id = 'af10a188-735c-4084-93da-9a957e194b6a' and criado_por_nome = 'Matheus Spinelli — OP A1846 (Tracker), Nucleon igual ao Slimled4, 08/12/2026';
