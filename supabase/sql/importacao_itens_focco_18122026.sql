-- Importação de itens do Focco (lista 181226.xls, 18/12/2026), pedido do usuário.
-- Mesmas regras das cargas anteriores (decididas em 22/10/2026): só entra código que NÃO está no cadastro e NUNCA foi
-- excluído dele (conferido contra o cadastro e a cópia cadastro_itens_conjunto_eletrico_apagados_20261021);
-- qualquer nome com "conjunto elétrico" fica de fora (só existe o gatilho 1687); item que já existe não é atualizado.
-- Entram 10 itens (5269 e 5276 a 5284). O 5269 ficou de fora em 14/12 e entra agora porque o Focco o completou.
-- Ficaram de fora: 70 conjuntos elétricos por PV; 4576 (inativo no Focco); 5103 (sem grupo, unidade e NCM no Focco).
-- Nenhuma divergência ACN × Detech.
-- Custo 0, origem externa, sem controle de estoque (padrões da tabela). Marca para poder desfazer: criado_por = 'importacao_erp_18122026'.
insert into public.cadastro_itens (codigo, nome, categoria, unidade, ncm, marca, criado_por)
select v.codigo, v.nome, v.categoria, v.unidade, v.ncm, v.marca, 'importacao_erp_18122026'
from (values
('5269','SPRAY LIMPA TELA','MATERIAL DE USO E CONSUMO','UN','34029090',''),
('5276','CONJUNTO VELOCIMETRO V STROM 1050 XT','MERCADORIA PARA REVENDA','UN','73181500',''),
('5277','SUPORTE S/ PINT. PÇ1 P/ BARRA SIN. C/ RACK DE TETO RANGER','PRODUTO EM PROCESSO','UN','72104910',''),
('5278','SUPORTE S/ PINT. PÇ2 P/ BARRA SIN. C/ RACK DE TETO RANGER','PRODUTO EM PROCESSO','UN','72104910',''),
('5279','SUPORTE S/ PINT. RETO CONTROLADOR U100W CONSOLE CRETA','PRODUTO EM PROCESSO','UN','72104910',''),
('5280','SUPORTE S/ PINT. DUPLO SINALIZAÇÃO LINEAR FLASH RETROVISOR','PRODUTO EM PROCESSO','UN','72104910',''),
('5281','ENGATE FIXO TORO 22/ DIESEL 700KG','PRODUTO ACABADO','UN','87169090',''),
('5282','TOMADA FÊMEA 6 POLOS CROMADA','PRODUTO ACABADO','UN','87169090',''),
('5283','BOLA P/ ENGATE CROMO 0,50X100MM CAPO','PRODUTO ACABADO','UN','87169090',''),
('5284','CAPA CROMADA INOX 86 MM CAPO','PRODUTO ACABADO','UN','87169090','')
) as v(codigo, nome, categoria, unidade, ncm, marca)
where not exists (select 1 from public.cadastro_itens c where c.codigo = v.codigo)
  and not exists (select 1 from public.cadastro_itens_conjunto_eletrico_apagados_20261021 a where a.codigo = v.codigo);
