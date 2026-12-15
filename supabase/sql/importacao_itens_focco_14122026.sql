-- Importação de itens do Focco (lista 141226.xls, 14/12/2026), pedido do usuário.
-- Mesmas regras das cargas anteriores (decididas em 22/10/2026): só entra código que NÃO está no cadastro e NUNCA foi
-- excluído dele (conferido contra o cadastro e a cópia cadastro_itens_conjunto_eletrico_apagados_20261021);
-- qualquer nome com "conjunto elétrico" fica de fora (só existe o gatilho 1687); item que já existe não é atualizado.
-- Entram 30 itens (5244 a 5275). Ficaram de fora: 70 conjuntos elétricos por PV;
-- 4576 (inativo no Focco); 5103 e 5269 (sem grupo, unidade e NCM no Focco).
-- Divergências ACN × Detech (valeu a ACN): 5245, 5263.
-- Custo 0, origem externa, sem controle de estoque (padrões da tabela). Marca para poder desfazer: criado_por = 'importacao_erp_14122026'.
insert into public.cadastro_itens (codigo, nome, categoria, unidade, ncm, marca, criado_por)
select v.codigo, v.nome, v.categoria, v.unidade, v.ncm, v.marca, 'importacao_erp_14122026'
from (values
('5244','RADIO PORTATIL INTELBRAS RPD8 VHF 136 174 MHZ 48CH 5W','MERCADORIA PARA REVENDA','UN','85171490',''),
('5245','CLIPS CABO AÇO GALV. 10MM 3/8','MATERIA-PRIMA','UN','73269090',''),
('5246','JOGO SOQUETE IMPACTO CURTO 1/2"','MATERIAL DE USO E CONSUMO','UN','82079000',''),
('5247','REBITE REPUXO ALUMINIO 4,8X40 - CX','MATERIA-PRIMA','UN','83082000',''),
('5248','PARAFUSO PANELA PHILIPS 3X25','MATERIA-PRIMA','UN','73181500',''),
('5249','ARRUELA LISA ZB 1/8"','MATERIA-PRIMA','UN','73182200',''),
('5250','TUBO DE ACO QUADRADO PRETO 60X60 MM PAREDE: 2MM COMP. 6000MM','MATERIA-PRIMA','MT','73066100',''),
('5251','BORNE BANANA PRETO','MATERIA-PRIMA','UN','85366990',''),
('5252','RESISTOR 1/4W 4,7 OHMS','MATERIA-PRIMA','UN','85332110',''),
('5253','RESISTOR 1/4W 47K OHMS','MATERIA-PRIMA','UN','85332110',''),
('5255','DIODO ZENNER 1NA4742','MATERIA-PRIMA','UN','85411011',''),
('5256','RESISTOR 1/4W 2,2K OHMS','MATERIA-PRIMA','UN','85332110',''),
('5257','DIODO ZENNER 1N4744','MATERIA-PRIMA','UN','85411011',''),
('5258','GARRA JACARE 2,8CM 5A PRETO','MATERIA-PRIMA','UN','85369090',''),
('5259','PLUG BANANA PRETO','MATERIA-PRIMA','UN','85366990',''),
('5260','GARRA JACARE 2,8CM 5A VERMELHO','MATERIA-PRIMA','UN','85366990',''),
('5261','BORNE BANANA VERMELHO','MATERIA-PRIMA','UN','85366990',''),
('5262','PLUG BANANA VERMELHO','MATERIA-PRIMA','UN','85366990',''),
('5263','COPIA DE CARVAO DWE4120P','MATERIAL DE USO E CONSUMO','PAR','85452000',''),
('5264','MANDRIL 1/2 X1/2','MATERIAL DE USO E CONSUMO','UN','84661000',''),
('5265','ROTOR DWE4120P','MATERIAL DE USO E CONSUMO','UN','85030010',''),
('5266','TRANSISTOR IRF540','MATERIA-PRIMA','UN','85412199',''),
('5267','DIODO 1N4007','MATERIA-PRIMA','UN','85411092',''),
('5268','DIODO ZENNER 15V 1W','MATERIA-PRIMA','UN','85411091',''),
('5270','BRITEC REPAIR','MATERIAL DE USO E CONSUMO','UN','39079100',''),
('5271','CERA LIQUIDA INCOLOR 5LTS','MATERIAL DE USO E CONSUMO','UN','34052000',''),
('5272','PISTOLA DE PINTURA GRAVIDADE HVPL 1,7MM','MATERIAL DE USO E CONSUMO','UN','84242000',''),
('5273','CONJUNTO VALUVULA SOLENIODE PNEUMATICA','MERCADORIA PARA REVENDA','UN','85129000',''),
('5274','GRAVACAO CONTROLADOR SAE2000 PADRAO - 2','MERCADORIA PARA REVENDA','UN','85129000',''),
('5275','SNORKEL PARA FIAT TORO','MERCADORIA PARA REVENDA','UN','84213100','')
) as v(codigo, nome, categoria, unidade, ncm, marca)
where not exists (select 1 from public.cadastro_itens c where c.codigo = v.codigo)
  and not exists (select 1 from public.cadastro_itens_conjunto_eletrico_apagados_20261021 a where a.codigo = v.codigo);
