-- Montana LT (OP A1906.2612): suportes da barra no rack alto, 857 (x2) e 858 (x2), os mesmos da Strada.
-- O Matheus confirmou em 16/12/2026. Complementa o montana_a1906_estrutura.sql e usa a mesma marca, então o
-- montana_a1906_estrutura_reverter.sql também desfaz estas linhas. Para tirar só o suporte:
--   delete from veiculo_item_materiais m using cadastro_itens i where i.id = m.material_item_id and i.codigo in ('857','858')
--    and m.veiculo_id = '1960f579-0a8a-4fc2-81a2-4bdc6c97074e';
do $$
declare
  v_montana constant uuid := '1960f579-0a8a-4fc2-81a2-4bdc6c97074e';  -- GM Montana LT
  v_strada  constant uuid := 'abedbd06-6ea4-4867-9a73-fc39fc11beff';  -- Fiat Strada Volcano CD
  v_210     constant uuid := '381a84a9-9979-4b2b-a6c9-27dad42a4c04';
  v_marca   constant text := 'Matheus Spinelli — cópia da Strada e listas do Nucleon (OP A1906, Montana), 16/12/2026';
  v_user uuid;
  v_n int;
begin
  select count(*) into v_n from veiculo_item_materiais m join cadastro_itens i on i.id = m.material_item_id
   where m.veiculo_id = v_montana and i.codigo in ('857', '858');
  if v_n <> 0 then raise exception 'A Montana já tem o suporte de rack: nada foi gravado'; end if;

  insert into veiculo_item_materiais (veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, observacoes, ordem, criado_por_nome)
  select v_montana, m.item_id, m.opcao_id, m.material_item_id, m.quantidade, m.acao, m.observacoes, m.ordem, v_marca
    from veiculo_item_materiais m
    join cadastro_itens i on i.id = m.material_item_id
    join item_pergunta_opcoes o on o.id = m.opcao_id and o.rotulo = 'Alto'
   where m.veiculo_id = v_strada and m.item_id = v_210 and i.codigo in ('857', '858');
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Esperava 2 linhas (857 e 858) e copiei %', v_n; end if;

  select id into v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  if v_user is null then raise exception 'Usuário do histórico não encontrado'; end if;
  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'estrutura', 'veiculo_item_materiais', v_montana::text, null, null, null, 'CREATE',
    jsonb_build_object('descricao', 'Montana LT (OP A1906): suportes da barra no rack alto, 857 e 858, copiados da Strada', 'veiculo', v_montana));
end $$;
