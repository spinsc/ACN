-- Condição "só para veículo deste tipo" nas perguntas do cadastro de itens (pedido do usuário em 04/12/2026).
-- Motivo: a OP A1841.2612 (Hyundai Creta, carro) mostrava "Quantos no retrovisor? (moto, total da OP)", porque a pergunta é do ITEM (Nucleon) e
-- valia para qualquer veículo; sem resposta a OP não seguia ao PCP, então a Comercial respondeu 4 só para fechar a conta.
-- Coluna nula ou vazia = a pergunta vale em qualquer veículo (todas as perguntas que já existem continuam como estão). Valores: o `tipo` de `veiculos`
-- ('carros', 'motos', 'caminhoes'…). OP sem veículo do catálogo ainda mostra a pergunta (não dá para saber o tipo).
alter table public.item_perguntas add column if not exists quando_veiculo_tipo text[];

comment on column public.item_perguntas.quando_veiculo_tipo is
  'A pergunta só é feita quando o veículo da OP é de um destes tipos (veiculos.tipo). Nulo ou vazio = qualquer veículo, e também OP ainda sem veículo.';

-- as cinco perguntas "(moto, total da OP)": 244 e 245 (usadas só na estrutura da XRE300), 2911, 2912 e 2913 (Nucleon; nenhuma regra nem material as usa)
update public.item_perguntas
   set quando_veiculo_tipo = array['motos']
 where texto = 'Quantos no retrovisor? (moto, total da OP)'
   and quando_veiculo_tipo is null
   and id in ('afc0fae9-6c39-43c1-b2d1-e915d99129c9','4bcd060a-eb86-4e6a-a7fe-8fee35090cdd','fc85a976-e812-4823-a419-ff89b34a3963',
              '29ac5297-770d-4383-adca-41b9f7501eb6','eee46cf6-6fa5-452c-849f-0d43785efe06');
