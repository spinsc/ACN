-- Importação de itens do Focco (lista 081226.xls, 08/12/2026), pedido do usuário.
-- Mesmas regras das cargas anteriores (decididas em 22/10/2026): só entra código que NÃO está no cadastro e NUNCA foi
-- excluído dele (conferido contra o cadastro e a cópia cadastro_itens_conjunto_eletrico_apagados_20261021);
-- qualquer nome com "conjunto elétrico" fica de fora (só existe o gatilho 1687); item que já existe não é atualizado.
-- Entram 6 itens (5238 a 5243). Ficaram de fora: 70 conjuntos elétricos por PV (4519 a 5127, inclusive 4611, 4613 e 4614 com o
-- nome abreviado "ELETRICO PV ..."); 4576 (inativo no Focco, SIT = I); 5103 (FLUIDO DE FREIO MOPAR: sem grupo, unidade e NCM
-- nas duas empresas). ACN (empresa 1) e Detech (empresa 2) não divergiram em nenhum dos 6. Custo 0, origem externa, sem
-- controle de estoque (padrões da tabela). Marca de origem para poder desfazer: criado_por = 'importacao_erp_08122026'.
insert into public.cadastro_itens (codigo, nome, categoria, unidade, ncm, marca, criado_por)
select v.codigo, v.nome, v.categoria, v.unidade, v.ncm, v.marca, 'importacao_erp_08122026'
from (values
('5238','SUPORTE S/ PINT. SIN. DIANT. 4 LUZES DESC. FASTBACK','PRODUTO EM PROCESSO','UN','72104910',''),
('5239','PECA S/P - BANDEJA INTERLED3 TRASEIRO LE FASTBACK','PRODUTO EM PROCESSO','UN','72104910',''),
('5240','PECA S/P - BANDEJA INTERLED3 TRASEIRO LD FASTBACK','PRODUTO EM PROCESSO','UN','72104910',''),
('5241','SUPORTE S/ PINT. SIN. BANDEJA INTERLED3 TRASEIRO FASTBACK','PRODUTO EM PROCESSO','UN','72104910',''),
('5242','SUPORTE S/ PINT. INTERLED3 TRASEIRO - FASTBACK','PRODUTO EM PROCESSO','UN','72104910',''),
('5243','CONTROLADOR FS-5000 MOTORCYC REM 4T SEM MIC PDR FLASH','PRODUTO ACABADO','UN','85129000','')
) as v(codigo, nome, categoria, unidade, ncm, marca)
where not exists (select 1 from public.cadastro_itens c where c.codigo = v.codigo)
  and not exists (select 1 from public.cadastro_itens_conjunto_eletrico_apagados_20261021 a where a.codigo = v.codigo);
