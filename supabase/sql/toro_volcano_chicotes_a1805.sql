-- Chicotes que faltavam na estrutura da Fiat Toro Volcano 4x4 (OP A1805.2611, 03/12/2026).
--
-- Por que faltavam: a Volcano foi copiada da Toro Freedom em 30/11 (toro_volcano_estrutura_a1805.sql) só com as derivações frontais
-- "N vermelhos e 0 azuis" e o kit do chicote. O chicote principal (66) e a interligação (61) da Freedom dependem da barra, que a A1805
-- não vende, e as derivações traseiras ficaram de fora ("o usuário monta à mão"). Resultado: nenhuma regra batia com a OP (1 vermelho + 1 azul
-- na frente e 1 + 1 atrás, descaracterizado, bateria frontal, amplificador vendido) e o BOM saiu sem nenhum chicote.
--
-- Acrescenta 4 regras (autorizadas pelo usuário em 03/12/2026), só na Volcano, marcadas para dar para desfazer
-- (toro_volcano_chicotes_a1805_reverter.sql):
--   1) chicote principal 64: descaracterizado + bateria frontal (o mesmo da Ram, Ranger, Boxer e Titano; o 64 é suposição minha para a Toro);
--   2) interligação 114: descaracterizado + amplificador (1177) vendido;
--   3) derivação frontal 40 (2 luzes G2): 1 vermelho + 1 azul na frente;
--   4) derivação traseira 49 (2 luzes G2): 1 vermelho + 1 azul atrás.
do $$
declare
  v_veiculo constant uuid := '9a8d66bb-36e2-4265-a5bd-656ff7c807cc';
  v_marca constant text := 'Matheus Spinelli — chicotes da Volcano 4x4 (OP A1805), 03/12/2026';
  v_n int; v_regra uuid; v_it jsonb; v_cod text;
  v_lista constant text[] := array['244','245','1177','64','114','40','49'];
  v_f244 uuid; v_f245 uuid; v_a244 uuid; v_a245 uuid;
begin
  select count(*) into v_n from veiculos where id = v_veiculo and ativo;
  if v_n <> 1 then raise exception 'A Toro Volcano 4x4 não foi encontrada: nada foi gravado'; end if;
  select count(*) into v_n from veiculo_regras where veiculo_id = v_veiculo;
  if v_n <> 5 then raise exception 'A Volcano deveria ter 5 regras e tem %: nada foi gravado', v_n; end if;
  if exists (select 1 from veiculo_regras where veiculo_id = v_veiculo and criado_por_nome = v_marca) then
    raise exception 'As regras já foram gravadas: nada foi feito';
  end if;

  select jsonb_object_agg(codigo, id) into v_it from cadastro_itens where ativo and codigo = any (v_lista);
  foreach v_cod in array v_lista loop
    select count(*) into v_n from cadastro_itens where codigo = v_cod and ativo;
    if v_n <> 1 then raise exception 'Item de código % não confere com o cadastro (% ativos)', v_cod, v_n; end if;
  end loop;

  -- as quatro perguntas de quantidade, achadas pelo item e pelo texto (cada uma tem de ser única)
  select p.id into v_f244 from item_perguntas p where p.item_id = (v_it->>'244')::uuid and p.texto = 'Quantos na frente?';
  select p.id into v_f245 from item_perguntas p where p.item_id = (v_it->>'245')::uuid and p.texto = 'Quantos na frente?';
  select p.id into v_a244 from item_perguntas p where p.item_id = (v_it->>'244')::uuid and p.texto = 'Quantos atrás?';
  select p.id into v_a245 from item_perguntas p where p.item_id = (v_it->>'245')::uuid and p.texto = 'Quantos atrás?';
  if v_f244 is null or v_f245 is null or v_a244 is null or v_a245 is null then
    raise exception 'As perguntas de quantidade dos Slimled 244 e 245 não foram achadas';
  end if;

  -- 1) chicote principal: descaracterizado + bateria frontal
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Chicote principal: descaracterizado + bateria frontal', 10, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and ((p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado')
                            or (p.texto = 'A bateria é frontal ou traseira?' and o.rotulo = 'Frontal'));
  get diagnostics v_n = row_count;
  if v_n <> 2 then raise exception 'Esperava 2 condições de resposta e achei %', v_n; end if;
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'64')::uuid, 1, 'adicionar', 0);

  -- 2) interligação da sirene com o amplificador, só no descaracterizado
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Interligação da sirene com o amplificador S100W (sirene + descaracterizado)', 11, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, opcao_id)
  select v_regra, 'resposta', o.id from item_pergunta_opcoes o join item_perguntas p on p.id = o.pergunta_id
  where p.item_id is null and p.texto = 'O veículo é caracterizado?' and o.rotulo = 'Descaracterizado';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Esperava 1 condição de descaracterizado e achei %', v_n; end if;
  insert into veiculo_regra_condicoes (regra_id, tipo, item_id) values (v_regra, 'item', (v_it->>'1177')::uuid);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'114')::uuid, 1, 'adicionar', 0);

  -- 3) derivação frontal de 2 luzes: 1 vermelho + 1 azul na frente
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação frontal para 2 luzes (1 vermelho + 1 azul na frente)', 12, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values
    (v_regra, 'quantidade', v_f244, 1), (v_regra, 'quantidade', v_f245, 1);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'40')::uuid, 1, 'adicionar', 0);

  -- 4) derivação traseira de 2 luzes: 1 vermelho + 1 azul atrás
  insert into veiculo_regras (veiculo_id, nome, ordem, criado_por_nome)
  values (v_veiculo, 'Derivação traseira para 2 luzes (1 vermelho + 1 azul atrás)', 13, v_marca) returning id into v_regra;
  insert into veiculo_regra_condicoes (regra_id, tipo, pergunta_id, valor_numerico) values
    (v_regra, 'quantidade', v_a244, 1), (v_regra, 'quantidade', v_a245, 1);
  insert into veiculo_regra_materiais (regra_id, material_item_id, quantidade, acao, ordem)
  values (v_regra, (v_it->>'49')::uuid, 1, 'adicionar', 0);
end $$;
