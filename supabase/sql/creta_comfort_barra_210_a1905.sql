-- Creta Comfort: a barra 210 (G2 vermelha) passa a ter o mesmo material de instalação da barra 211 (G2 vermelha e azul), já configurada nesse carro.
-- Pedido do Matheus em 16/12/2026 (OP A1905.2612): "manter a barra mas copiar a estrutura de uma barra já configurada".
-- Só o material da barra: os chicotes e o amplificador vêm em seguida, por listas dele. Nenhuma lista de material de OP é mexida.
do $$
declare
  v_creta constant uuid := '4819e790-0405-42b1-b81a-51a55e010938';   -- Creta Comfort
  v_211   constant uuid := '056a66f4-8149-4026-b0b1-d0dee8369a75';
  v_210   constant uuid := '381a84a9-9979-4b2b-a6c9-27dad42a4c04';
  v_marca constant text := 'Matheus Spinelli — cópia da barra 211 (OP A1905), 16/12/2026';
  v_user uuid;
  v_r jsonb;
  v_n int;
begin
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_creta and item_id = v_210;
  if v_n <> 0 then raise exception 'A barra 210 já tem % linha(s) na Creta Comfort: nada foi copiado', v_n; end if;
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_creta and item_id = v_211;
  if v_n <> 8 then raise exception 'Esperava 8 linhas na barra 211 e encontrei %', v_n; end if;

  v_r := estrutura_copiar_item(v_211, v_210, false, true, false, v_creta, v_marca);
  if (v_r->>'materiais')::int <> 8 or (v_r->>'materiais_sem_resposta')::int <> 0 then
    raise exception 'Cópia diferente do esperado: %', v_r;
  end if;

  select id into v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  if v_user is null then raise exception 'Usuário do histórico não encontrado'; end if;
  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'estrutura', 'cadastro_itens', v_210::text, null, null, null, 'CREATE',
    jsonb_build_object('descricao', 'Copiou para a barra 210 o que havia na barra 211, no carro Creta Comfort: 8 linha(s) de material', 'origem', v_211, 'destino', v_210, 'veiculo', v_creta));
end $$;
