-- Creta Comfort: chicotes da barra 210 e derivação frontal de 4 luzes, pela lista que o Matheus passou em 16/12/2026 (OP A1905.2612).
-- A lista traz 49 na "Dianteira p/ 4 luzes"; no cadastro o 49 é o traseiro de 2 luzes, então vai o 41 (dianteiro de 4 luzes), pelo nome.
-- O amplificador da lista já está no carro, dentro da sirene: nada é acrescentado. Nenhuma lista de material de OP é mexida.
do $$
declare
  v_creta constant uuid := '4819e790-0405-42b1-b81a-51a55e010938';   -- Creta Comfort
  v_211   constant uuid := '056a66f4-8149-4026-b0b1-d0dee8369a75';
  v_210   constant uuid := '381a84a9-9979-4b2b-a6c9-27dad42a4c04';
  v_marca constant text := 'Matheus Spinelli — lista de chicotes (OP A1905), 16/12/2026';
  v_nome4 constant text := 'Derivação frontal para 4 luzes (2 vermelhos + 2 azuis na frente)';
  v_user uuid;
  v_41 uuid;
  v_regra uuid;
  v_r jsonb;
  v_n int;
begin
  select count(*) into v_n from veiculo_regras r join veiculo_regra_condicoes c on c.regra_id = r.id
   where r.veiculo_id = v_creta and c.item_id = v_210;
  if v_n <> 0 then raise exception 'A Creta Comfort já tem regra da barra 210: nada foi gravado'; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_creta and nome = v_nome4;
  if v_n <> 0 then raise exception 'A derivação de 4 luzes já existe: nada foi gravado'; end if;

  -- principal (66) e interligação da sirene (61): as mesmas duas regras da barra 211, agora para a 210
  v_r := estrutura_copiar_item(v_211, v_210, false, false, true, v_creta, v_marca);
  if (v_r->>'regras')::int <> 2 or (v_r->>'regras_puladas')::int <> 0 then
    raise exception 'Cópia diferente do esperado: %', v_r;
  end if;
  update veiculo_regras set nome = nome || ' (barra 210)' where veiculo_id = v_creta and criado_por_nome = v_marca;
  select count(*) into v_n from veiculo_regra_materiais m join veiculo_regras r on r.id = m.regra_id join cadastro_itens i on i.id = m.material_item_id
   where r.veiculo_id = v_creta and r.criado_por_nome = v_marca and i.codigo in ('66', '61') and m.quantidade = 1;
  if v_n <> 2 then raise exception 'Esperava os chicotes 66 e 61 e encontrei % linha(s)', v_n; end if;

  -- derivação frontal de 4 luzes (41), igual à do carro "CRETA"
  select id into v_41 from cadastro_itens where codigo = '41' and ativo;
  if v_41 is null then raise exception 'Chicote 41 não encontrado'; end if;
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome) values (v_creta, v_nome4, 2, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico)
  select v_regra, 'quantidade', p.id, 2 from item_perguntas p join cadastro_itens i on i.id = p.item_id
   where i.codigo in ('244', '245') and p.texto = 'Quantos na frente?';
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Esperava 2 condições e gravei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem) values (v_regra, v_41, 1, 'adicionar', 1);

  select id into v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  if v_user is null then raise exception 'Usuário do histórico não encontrado'; end if;
  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'estrutura', 'veiculo_regras', v_creta::text, null, null, null, 'CREATE',
    jsonb_build_object('descricao', 'Creta Comfort: 3 regras de chicote pela lista da OP A1905 (principal 66 e interligação 61 para a barra 210; derivação frontal de 4 luzes, 41)', 'veiculo', v_creta));
end $$;
