-- Desfaz ranger_2019_sirene_d100r_igual_d100s_a1822: apaga só as 7 linhas marcadas da Sirene D100R (1275) no veículo RANGER 2019.
delete from veiculo_item_materiais
where veiculo_id = '15bde353-93fb-4fdf-970b-e87e0f451024'
  and item_id = '9bb6d98a-cdaa-47ac-872d-53c69388e982'
  and criado_por_nome = 'Matheus Spinelli — OP A1822 (RANGER 2019), sirene D100R igual à D100S, 04/12/2026';
