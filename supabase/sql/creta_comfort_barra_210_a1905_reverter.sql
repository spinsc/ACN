-- Desfaz creta_comfort_barra_210_a1905.sql: apaga só as linhas copiadas para a barra 210 na Creta Comfort.
-- Não mexe em lista de material já salva em OP.
delete from veiculo_item_materiais
 where veiculo_id = '4819e790-0405-42b1-b81a-51a55e010938'
   and item_id = '381a84a9-9979-4b2b-a6c9-27dad42a4c04'
   and criado_por_nome = 'Matheus Spinelli — cópia da barra 211 (OP A1905), 16/12/2026';
