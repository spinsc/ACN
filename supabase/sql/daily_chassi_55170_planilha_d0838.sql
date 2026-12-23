-- Iveco Daily Chassi 55-170: completa a estrutura pela planilha 314 (OPL D0838), passada pelo Matheus em 16/12/2026.
-- 1) Aba CHICOTE: o parafuso do suporte do relé é o 2253, não o 303 que tinha ido como na Daily CD.
-- 2) Aba BARRA SINALIZADORA: a fixação e a ligação da barra 200, presas à resposta "Não tem rack" (como na Ranger).
--    O conector é o 760 (4 vias), não o 597 escrito na planilha (2 vias no cadastro): decisão do Matheus.
--    Terminal e selo sem código na planilha: 33 e 35. Nenhuma lista de material de OP é mexida.
do $$
declare
  v_daily constant uuid := 'd038ea7c-c712-44d3-aea4-8e8bdb16afb7';
  v_marca constant text := 'Matheus Spinelli — planilha OPL D0838 (Daily 55-170), 16/12/2026';
  v_marca_chicote constant text := 'Matheus Spinelli — chicotes da OP D0838, 16/12/2026';
  v_sem_rack constant uuid := '1a8e9084-70bd-440a-aee1-dd43a8cc6637';
  v_200 uuid;
  v_303 uuid;
  v_2253 uuid;
  v_user uuid;
  v_n int;
begin
  select count(*) into v_n from veiculo_item_materiais where veiculo_id = v_daily;
  if v_n <> 0 then raise exception 'A Daily 55-170 já tem material por item: nada foi gravado'; end if;
  select id into strict v_200 from cadastro_itens where codigo = '200' and ativo;
  select id into strict v_303 from cadastro_itens where codigo = '303' and ativo;
  select id into strict v_2253 from cadastro_itens where codigo = '2253' and ativo;
  if not exists (select 1 from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
                  where o.id = v_sem_rack and p.item_id = v_200 and o.rotulo = 'Não tem rack') then
    raise exception 'A opção "Não tem rack" da barra 200 não foi encontrada';
  end if;

  update veiculo_regra_materiais m set material_item_id = v_2253
    from veiculo_regras r
   where r.id = m.regra_id and r.veiculo_id = v_daily and r.criado_por_nome = v_marca_chicote and m.material_item_id = v_303;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Esperava trocar 1 parafuso e troquei %', v_n; end if;

  insert into veiculo_item_materiais (veiculo_id, item_id, opcao_id, material_item_id, quantidade, acao, ordem, criado_por_nome)
  select v_daily, v_200, v_sem_rack, c.id, t.qtd, 'adicionar', t.ordem, v_marca
    from (values (1, '2963', 2), (2, '905', 2), (3, '341', 6), (4, '139', 12),
                 (5, '291', 6), (6, '760', 1), (7, '33', 4), (8, '35', 4)) as t(ordem, codigo, qtd)
    join cadastro_itens c on c.codigo = t.codigo and c.ativo;
  get diagnostics v_n = row_count;
  if v_n <> 8 then raise exception 'Esperava 8 materiais da barra e gravei %', v_n; end if;

  select id into strict v_user from auth_usuarios where nome = 'MATHEUS SPINELLI';
  insert into audit_log (user_id, user_nome, module, entity_type, entity_id, field_name, old_value, new_value, change_type, metadata)
  values (v_user, 'MATHEUS SPINELLI', 'estrutura', 'veiculo_item_materiais', v_daily::text, null, null, null, 'CREATE',
    jsonb_build_object('descricao', 'Daily Chassi 55-170, planilha OPL D0838: 8 materiais da barra 200 (sem rack) e parafuso do suporte do relé trocado de 303 para 2253', 'veiculo', v_daily));
end $$;
