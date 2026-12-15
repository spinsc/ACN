-- Desfaz xre300_nucleon_demais_materiais_iguais_ao_slimled4_a1836: apaga só as 46 linhas marcadas (os 3 suportes de cada Nucleon, gravados antes, ficam).
delete from veiculo_item_materiais
where veiculo_id = '46673d33-6953-4ac3-b97f-874e9477bde8'
  and criado_por_nome = 'Matheus Spinelli — OP A1836 (XRE300), demais materiais do Nucleon iguais ao Slimled4, 04/12/2026';
