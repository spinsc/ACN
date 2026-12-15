-- Interled2 vermelho (225) do veículo "Ranger XLS CD" (OP D0841.2611, que vende 4 Interled2 vermelhos para a frente):
-- mesma estrutura que o 225 ganhou no veículo "DAILY CD" em 03/12/2026 (planilha 306): 8 materiais por luz, só na frente,
-- multiplicados pela pergunta "Quantos na frente?". Pedido do usuário em 04/12/2026. O 225 não tinha estrutura neste veículo
-- (só 1177, 243, 244 e 1287); nada existente é alterado, só se acrescentam linhas marcadas (reverter: ..._reverter.sql).
-- Aplicado em produção em 04/12/2026 (migração ranger_xls_cd_interled2_vermelho_frente_d0841).
do $$
declare
  v_daily constant uuid := 'd13a041a-7530-4a6c-8c3e-d958b8ca6ffb';
  v_ranger constant uuid := '6e7e4621-da94-40a0-a6ad-56867fbf1ab2';
  v_i225 constant uuid := '6f753c5e-ffb8-42f4-a005-0e08779d5878';
  v_marca constant text := 'Matheus Spinelli — OP D0841 (Ranger XLS CD), Interled2 da frente igual ao da Daily, 04/12/2026';
  v_n int;
begin
  select count(*) into v_n from veiculos where id = v_ranger and ativo and modelo = 'Ranger XLS CD';
  if v_n <> 1 then raise exception 'Veículo Ranger XLS CD não confere: nada foi gravado'; end if;
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_ranger and item_id = v_i225;
  if v_n <> 0 then raise exception 'O Interled2 já tem % materiais neste veículo: nada foi gravado', v_n; end if;
  select count(*) into v_n from veiculo_item_materiais m join cadastro_itens c on c.id = m.material_item_id
  where m.veiculo_id = v_daily and m.item_id = v_i225 and c.ativo;
  if v_n <> 8 then raise exception 'Esperava 8 materiais ativos do Interled2 na Daily e achei %', v_n; end if;

  insert into veiculo_item_materiais (veiculo_id, item_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome, multiplicar_pergunta_id)
  select v_ranger, item_id, material_item_id, quantidade, acao, observacoes, ordem, v_marca, multiplicar_pergunta_id
  from veiculo_item_materiais where veiculo_id = v_daily and item_id = v_i225;
  get diagnostics v_n = row_count;
  if v_n <> 8 then raise exception 'Esperava gravar 8 materiais e gravei %', v_n; end if;
end $$;
