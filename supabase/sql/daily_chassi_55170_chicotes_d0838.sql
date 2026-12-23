-- Iveco Daily Chassi 55-170 (2022): chicotes e suporte do relé que o Matheus passou em 16/12/2026 (OP D0838.2611).
-- "Chicote somente barra" = 115; "suporte para relé" = kit 782 + parafuso 303, como na Daily CD; "chicote 24 V" = 4219.
-- O veículo não tinha estrutura. Nenhuma lista de material de OP é mexida e a fixação da barra não entra (não foi passada).
do $$
declare
  v_daily constant uuid := 'd038ea7c-c712-44d3-aea4-8e8bdb16afb7';
  v_marca constant text := 'Matheus Spinelli — chicotes da OP D0838, 16/12/2026';
  v_user uuid;
  v_regra uuid;
  v_cond uuid;
  v_mat uuid;
  v_n int;
  r record;
begin
  if not exists (select 1 from veiculos where id = v_daily and modelo = 'DAILY Chassi 55-170') then
    raise exception 'Veículo não encontrado: nada foi gravado';
  end if;
  select (select count(*) from veiculo_regras where veiculo_id = v_daily)
       + (select count(*) from veiculo_item_materiais where veiculo_id = v_daily) into v_n;
  if v_n <> 0 then raise exception 'A Daily Chassi 55-170 já tem estrutura: nada foi gravado'; end if;

  for r in
    select * from (values
      (1, 'Chicote somente barra (barra âmbar 115 cm vendida)', '200', array['115']),
      (2, 'Kit do chicote: suporte do relé e porta-fusíveis (Conjunto Elétrico vendido)', '1687', array['782', '303']),
      (3, 'Chicote 24 V (conversor 24 V para 12 V vendido)', '1372', array['4219'])
    ) as t(ordem, nome, item, materiais)
  loop
    select id into strict v_cond from cadastro_itens where codigo = r.item and ativo;
    insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
    values (v_daily, r.nome, r.ordem, v_marca) returning id into v_regra;
    insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', v_cond);
    for i in 1 .. array_length(r.materiais, 1) loop
      select id into strict v_mat from cadastro_itens where codigo = r.materiais[i] and ativo;
      insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
      values (v_regra, v_mat, 1, 'adicionar', i);
    end loop;
  end loop;

  select count(*) into v_n from veiculo_regra_materiais m join veiculo_regras g on g.id = m.regra_id where g.veiculo_id = v_daily;
  if v_n <> 4 then raise exception 'Esperava 4 materiais e gravei %', v_n; end if;

  select id into strict v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'estrutura', 'veiculo_regras', v_daily::text, null, null, null, 'CREATE',
    jsonb_build_object('descricao', 'Daily Chassi 55-170: 3 regras pela OP D0838 (chicote somente barra 115; suporte do relé 782 + parafuso 303; chicote 24 V 4219)', 'veiculo', v_daily));
end $$;
